import React, { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Switch from '@mui/material/Switch';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import Field from '../../components/Field';

const RULE = 'At least 10 characters with an upper-case letter, a lower-case letter and a digit.';
const ROLE_NOTE = { Admin: 'Can view and change everything, and manage users.', Viewer: 'Can view everything but cannot make changes.' };

export default function UserDialog({ user, isSelf, saving, errors = {}, onClose, onSubmit }) {
  const isAdd = !user;
  const [f, setF] = useState({ email: user?.email || '', name: user?.name || '', role: user?.role || 'Viewer', password: '', isActive: user?.isActive ?? true });
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));
  const ok = f.name.trim() && (!isAdd || (f.email.trim() && f.password));

  return (
    <Dialog open onClose={onClose} slotProps={{ paper: { style: { width: 480, maxWidth: '100%', borderRadius: 16 } } }}>
      <form onSubmit={(e) => { e.preventDefault(); if (ok && !saving) onSubmit(f); }}>
        <div className="flex items-center justify-between border-b border-[#ececec] px-6 py-5">
          <div className="text-lg font-semibold">{isAdd ? 'Add user' : 'Edit user'}</div>
          <IconButton size="small" onClick={onClose} aria-label="Close"><CloseIcon /></IconButton>
        </div>
        <div className="flex flex-col gap-4 px-6 py-5">
          {errors.user && <div className="text-[13px] text-[#c0392b]">{errors.user}</div>}
          <Field label="Email" required>
            <TextField type="email" value={f.email} onChange={(e) => set('email', e.target.value)} disabled={!isAdd} autoComplete="off" autoFocus={isAdd}
              error={!!errors.email} helperText={errors.email || (isAdd ? 'Used to sign in. It cannot be changed later.' : '')} slotProps={{ htmlInput: { maxLength: 254 } }} />
          </Field>
          <Field label="Name" required>
            <TextField value={f.name} onChange={(e) => set('name', e.target.value)} error={!!errors.name} helperText={errors.name} autoFocus={!isAdd} slotProps={{ htmlInput: { maxLength: 60 } }} />
          </Field>
          <Field label="Role" required>
            <TextField select value={f.role} onChange={(e) => set('role', e.target.value)} disabled={isSelf} error={!!errors.role}
              helperText={errors.role || (isSelf ? 'You cannot change your own role.' : ROLE_NOTE[f.role])}>
              <MenuItem value="Admin">Admin</MenuItem>
              <MenuItem value="Viewer">Viewer</MenuItem>
            </TextField>
          </Field>
          {isAdd && (
            <Field label="Temporary password" required>
              <TextField type="password" value={f.password} onChange={(e) => set('password', e.target.value)} autoComplete="new-password" error={!!errors.password} helperText={errors.password || RULE}
                slotProps={{ htmlInput: { maxLength: 128 } }} />
            </Field>
          )}
          {!isAdd && (
            <label className="flex cursor-pointer items-center gap-3 text-[13.5px] font-medium">
              <Switch checked={f.isActive} onChange={() => set('isActive', !f.isActive)} disabled={isSelf} />
              {f.isActive ? 'Active: can sign in' : 'Inactive: cannot sign in'}
            </label>
          )}
        </div>
        <div className="flex justify-end gap-2.5 border-t border-[#ececec] px-6 py-4">
          <Button variant="outlined" color="inherit" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={!ok || saving}>{saving ? 'Saving…' : isAdd ? 'Add user' : 'Save'}</Button>
        </div>
      </form>
    </Dialog>
  );
}
