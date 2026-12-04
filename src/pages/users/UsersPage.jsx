import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Table from '@mui/material/Table';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Snackbar from '@mui/material/Snackbar';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/EditOutlined';
import KeyIcon from '@mui/icons-material/VpnKeyOutlined';
import UnlockIcon from '@mui/icons-material/LockOpenOutlined';
import UserDialog from './UserDialog';
import ResetPasswordDialog from './ResetPasswordDialog';
import { usersApi } from '../../lib/api';
import { fmt } from '../../lib/dates';

const lc = (x) => (x || '').toLowerCase();
const statusOf = (u) => (!u.isActive ? 'Inactive' : u.isLocked ? 'Locked' : 'Active');
const STATUS_COLOR = { Active: '#1a9b57', Inactive: '#8a8a8a', Locked: '#c0392b' };
const EMPTY_F = { q: '', role: '', status: '' };
const firstErrors = (fields) => Object.fromEntries(Object.entries(fields || {}).map(([k, v]) => [k, v[0]]));

export default function UsersPage({ me }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [F, setF] = useState(EMPTY_F);
  const [dialog, setDialog] = useState(null); // { user? }
  const [reset, setReset] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const headRef = useRef(null);
  const [head1, setHead1] = useState(34);

  useLayoutEffect(() => {
    const el = headRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => setHead1(el.getBoundingClientRect().height));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const load = () => {
    setLoading(true); setLoadError('');
    usersApi.list().then(setUsers).catch((e) => setLoadError(e.message)).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const list = useMemo(() => users.filter((u) =>
    (!F.q || lc(`${u.name} ${u.email}`).includes(lc(F.q))) && (!F.role || u.role === F.role) && (!F.status || statusOf(u) === F.status)), [users, F]);
  const setFk = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const replace = (u) => setUsers((s) => s.map((x) => (x.id === u.id ? u : x)));

  const save = async (f) => {
    setSaving(true); setErrors({});
    try {
      if (dialog.user) {
        replace(await usersApi.update(dialog.user.id, { name: f.name.trim(), role: f.role, isActive: f.isActive }));
        setToast('User updated');
      } else {
        const u = await usersApi.create({ email: f.email.trim(), name: f.name.trim(), role: f.role, password: f.password });
        setUsers((s) => [...s, u]);
        setToast(`${u.name} added`);
      }
      setDialog(null);
    } catch (e) {
      const fe = firstErrors(e.fields);
      setErrors(Object.keys(fe).length ? fe : { user: e.message });
    } finally {
      setSaving(false);
    }
  };
  const doReset = async (password) => {
    setSaving(true); setErrors({});
    try {
      await usersApi.resetPassword(reset.id, password);
      replace({ ...reset, isLocked: false });
      setReset(null); setToast('Password reset');
    } catch (e) {
      setErrors({ password: firstErrors(e.fields).password || e.message });
    } finally {
      setSaving(false);
    }
  };
  const unlock = async (u) => {
    try { replace(await usersApi.unlock(u.id)); setToast(`${u.name} unlocked`); } catch (e) { setToast(e.message); }
  };

  const hasF = Object.values(F).some(Boolean);
  const iconBtn = { color: '#111' };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-[18px] flex flex-none items-start gap-4">
        <div>
          <div className="text-[22px] font-semibold tracking-tight">Users</div>
          <div className="mt-[3px] text-[13px] text-muted">People who can sign in to this portal, and what they are allowed to do.</div>
        </div>
        <div className="flex-1" />
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setErrors({}); setDialog({}); }} sx={{ height: 38, whiteSpace: 'nowrap', flex: 'none' }}>Add user</Button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[10px] border border-line bg-white">
        <div className="min-h-0 flex-1 overflow-auto">
          <Table sx={{ minWidth: 860 }} size="small">
            <TableHead>
              <TableRow ref={headRef} sx={{ '& th': { fontSize: 11, fontWeight: 600, letterSpacing: '.08em', color: '#6b6b6b', borderBottom: 'none', pb: 0.5, pt: 1.5, position: 'sticky', top: 0, zIndex: 3, bgcolor: '#fff' } }}>
                {['USER', 'ROLE', 'STATUS', 'CREATED', ''].map((h) => <TableCell key={h} sx={{ whiteSpace: 'nowrap' }}>{h}</TableCell>)}
              </TableRow>
              <TableRow sx={{ '& th': { pb: 1.5, fontWeight: 400, position: 'sticky', top: head1, zIndex: 3, bgcolor: '#fff', borderBottom: '1px solid #e6e6e6' } }}>
                <TableCell><TextField placeholder="Search name or email" value={F.q} onChange={setFk('q')} /></TableCell>
                <TableCell>
                  <TextField select value={F.role} onChange={setFk('role')} slotProps={{ select: { displayEmpty: true, renderValue: (v) => v || <span className="text-[#8a8a8a]">All roles</span> } }}>
                    <MenuItem value="">All roles</MenuItem><MenuItem value="Admin">Admin</MenuItem><MenuItem value="Viewer">Viewer</MenuItem>
                  </TextField>
                </TableCell>
                <TableCell>
                  <TextField select value={F.status} onChange={setFk('status')} slotProps={{ select: { displayEmpty: true, renderValue: (v) => v || <span className="text-[#8a8a8a]">All status</span> } }}>
                    <MenuItem value="">All status</MenuItem>{Object.keys(STATUS_COLOR).map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                  </TextField>
                </TableCell>
                <TableCell /><TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {list.map((u) => {
                const st = statusOf(u), self = u.id === me.id;
                return (
                  <TableRow key={u.id} hover sx={{ opacity: u.isActive ? 1 : 0.55 }}>
                    <TableCell>
                      <div className="font-semibold">{u.name}{self && <span className="ml-2 text-[11px] font-normal text-[#8a8a8a]">(you)</span>}</div>
                      <div className="mt-0.5 text-xs text-[#8a8a8a]">{u.email}</div>
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex h-[22px] items-center rounded-full px-2.5 text-[11.5px] ${u.role === 'Admin' ? 'bg-ink text-white' : 'bg-[#f1f1f1] text-[#333]'}`}>{u.role}</span>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 text-[13px]"><span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[st] }} />{st}</span>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}><span className="font-mono text-[12.5px] text-[#333]">{fmt(u.createdAt.slice(0, 10))}</span></TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      {u.isLocked && <Tooltip title="Unlock account"><IconButton size="small" aria-label="Unlock account" onClick={() => unlock(u)} sx={iconBtn}><UnlockIcon fontSize="small" /></IconButton></Tooltip>}
                      <Tooltip title="Reset password"><IconButton size="small" aria-label="Reset password" onClick={() => { setErrors({}); setReset(u); }} sx={iconBtn}><KeyIcon fontSize="small" /></IconButton></Tooltip>
                      <Tooltip title="Edit user"><IconButton size="small" aria-label="Edit user" onClick={() => { setErrors({}); setDialog({ user: u }); }} sx={iconBtn}><EditIcon fontSize="small" /></IconButton></Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        {loading && <div className="px-5 py-12 text-center text-[13px] text-[#8a8a8a]">Loading users…</div>}
        {loadError && <div className="px-5 py-12 text-center text-[13px] text-[#c0392b]">{loadError} <span onClick={load} className="cursor-pointer text-[#111] underline">Try again</span></div>}
        {!loading && !loadError && list.length === 0 && <div className="px-5 py-12 text-center text-[13px] text-[#8a8a8a]">No users match your search.</div>}
        <div className="flex flex-none gap-4 border-t border-line px-5 py-3 text-[12.5px] text-muted">
          <span>Showing {list.length} of {users.length} users</span>
          {hasF && <span onClick={() => setF(EMPTY_F)} className="cursor-pointer text-[#111] underline">Clear filters</span>}
        </div>
      </div>

      {dialog && <UserDialog key={dialog.user?.id || 'add'} user={dialog.user} isSelf={dialog.user?.id === me.id} saving={saving} errors={errors} onClose={() => setDialog(null)} onSubmit={save} />}
      {reset && <ResetPasswordDialog user={reset} saving={saving} error={errors.password} onClose={() => setReset(null)} onSubmit={doReset} />}
      <Snackbar open={!!toast} autoHideDuration={2800} onClose={() => setToast('')} message={toast} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} />
    </div>
  );
}
