import React, { useEffect, useState } from 'react';
import TenantsPage from './pages/tenants/TenantsPage';
import UsagePage from './pages/usage/UsagePage';
import LoginPage from './pages/LoginPage';
import { getSession, clearSession, UNAUTHORIZED_EVENT } from './lib/auth';
import SettingsIcon from '@mui/icons-material/SettingsOutlined';
import LayersIcon from '@mui/icons-material/LayersOutlined';
import GroupsIcon from '@mui/icons-material/GroupsOutlined';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import AppsIcon from '@mui/icons-material/Apps';
import HelpIcon from '@mui/icons-material/HelpOutlineOutlined';
import ManageAccountsIcon from '@mui/icons-material/ManageAccountsOutlined';
import UsersPage from './pages/users/UsersPage';
import ChangePasswordDialog from './components/ChangePasswordDialog';
import Snackbar from '@mui/material/Snackbar';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Divider from '@mui/material/Divider';
import ListItemIcon from '@mui/material/ListItemIcon';
import KeyIcon from '@mui/icons-material/VpnKeyOutlined';
import LogoutIcon from '@mui/icons-material/LogoutOutlined';

const NAV = [
  ['tenant', 'Tenant', SettingsIcon], ['form', 'Form Config', LayersIcon], ['cust', 'Customers', GroupsIcon],
  ['usage', 'Usage', ShowChartIcon], ['apps', 'Apps', AppsIcon],
];
const ADMIN_NAV = ['users', 'Users', ManageAccountsIcon];
const LIVE = ['tenant', 'usage', 'users'];

export default function App() {
  const [page, setPage] = useState('tenant');
  const [session, setSession] = useState(getSession);
  const [notice, setNotice] = useState('');
  const [pwOpen, setPwOpen] = useState(false);
  const [menuEl, setMenuEl] = useState(null);
  const [toast, setToast] = useState('');
  useEffect(() => {
    const out = () => { setSession(null); setNotice('Your session has expired. Please sign in again.'); };
    window.addEventListener(UNAUTHORIZED_EVENT, out);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, out);
  }, []);
  const signOut = () => { setMenuEl(null); clearSession(); setSession(null); setNotice(''); setPage('tenant'); };

  if (!session) return <LoginPage notice={notice} onSignedIn={(s) => { setNotice(''); setSession(s); }} />;
  const name = session.user.name;
  const nav = session.user.role === 'Admin' ? [...NAV, ADMIN_NAV] : NAV;
  return (
    <div className="flex h-screen overflow-hidden bg-canvas text-sm text-[#111]">
      <aside className="flex h-screen w-[82px] flex-none flex-col items-center bg-ink pb-3 pt-3.5 text-[#c9c9c9]">
        <div className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-white text-sm font-semibold text-ink">as</div>
        <div className="mt-[5px] text-[8px] tracking-[.14em] text-[#9a9a9a]">SOFTWARE</div>
        <div className="my-3.5 mb-2.5 w-16 border-t border-[#262626]" />
        <div className="mb-2 text-[8px] tracking-[.14em] text-[#6a6a6a]">ADMIN</div>
        {nav.map(([k, label, Icon]) => (
          <div key={k} onClick={() => LIVE.includes(k) && setPage(k)} title={LIVE.includes(k) ? label : `${label} (not in this scope)`}
            className={`mb-1 flex w-[62px] flex-col items-center gap-1 rounded-xl pb-[7px] pt-[9px] ${LIVE.includes(k) ? 'cursor-pointer hover:bg-[#1c1c1c]' : 'cursor-default opacity-50'} ${page === k ? 'bg-[#262626] text-white' : 'text-[#b5b5b5]'}`}>
            <Icon sx={{ fontSize: 22 }} /><span className="text-[10px] font-medium">{label}</span>
          </div>
        ))}
        <div className="flex-1" />
        <div className="mb-3 w-16 border-t border-[#262626]" />
        <div className="flex flex-col items-center gap-1"><HelpIcon sx={{ fontSize: 22 }} /><span className="text-[10px] font-medium">Help</span></div>
        <button type="button" aria-label="Account menu" aria-haspopup="menu" aria-expanded={!!menuEl} onClick={(e) => setMenuEl(e.currentTarget)}
          className={`mt-2.5 flex w-[66px] cursor-pointer flex-col items-center gap-1 rounded-xl pb-1.5 pt-[7px] hover:bg-[#1c1c1c] ${menuEl ? 'bg-[#1c1c1c]' : ''}`}>
          <div className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-[#262626] text-xs font-semibold text-white ring-1 ring-[#3a3a3a]">{name.charAt(0).toUpperCase()}</div>
          <div className="max-w-full truncate text-[9px] text-[#b5b5b5]">{name}</div>
        </button>
        <Menu anchorEl={menuEl} open={!!menuEl} onClose={() => setMenuEl(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
          slotProps={{ paper: { sx: { minWidth: 240, ml: 1, borderRadius: '12px', boxShadow: '0 8px 24px rgba(0,0,0,.16)' } } }}>
          <div className="px-4 pb-2.5 pt-3">
            <div className="truncate text-sm font-semibold">{name}</div>
            <div className="mt-0.5 truncate text-xs text-muted">{session.user.email}</div>
            <span className="mt-2 inline-flex h-[20px] items-center rounded-full bg-[#f1f1f1] px-2 text-[11px] text-[#333]">{session.user.role}</span>
          </div>
          <Divider />
          <MenuItem onClick={() => { setMenuEl(null); setPwOpen(true); }} sx={{ fontSize: 14, py: 1.25 }}><ListItemIcon><KeyIcon fontSize="small" /></ListItemIcon>Change password</MenuItem>
          <MenuItem onClick={signOut} sx={{ fontSize: 14, py: 1.25 }}><ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>Sign out</MenuItem>
        </Menu>
      </aside>
      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden px-7 pb-5 pt-[22px]">
        {page === 'tenant' ? <TenantsPage /> : page === 'users' ? <UsersPage me={session.user} /> : <UsagePage />}
      </main>
      {pwOpen && <ChangePasswordDialog onClose={() => setPwOpen(false)} onDone={() => { setPwOpen(false); setToast('Password changed'); }} />}
      <Snackbar open={!!toast} autoHideDuration={2800} onClose={() => setToast('')} message={toast} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} />
    </div>
  );
}
