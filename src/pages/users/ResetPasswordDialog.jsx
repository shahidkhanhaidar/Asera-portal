import React, { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import Field from '../../components/Field';

const RULE = 'At least 10 characters with an upper-case letter, a lower-case letter and a digit.';

export default function ResetPasswordDialog({ user, saving, error, onClose, onSubmit }) {
  const [pw, setPw] = useState('');
  return (
    <Dialog open onClose={onClose} slotProps={{ paper: { style: { width: 440, maxWidth: '100%', borderRadius: 16 } } }}>
      <form onSubmit={(e) => { e.preventDefault(); if (pw && !saving) onSubmit(pw); }}>
        <div className="flex items-center justify-between border-b border-[#ececec] px-6 py-5">
          <div className="text-lg font-semibold">Reset password</div>
          <IconButton size="small" onClick={onClose} aria-label="Close"><CloseIcon /></IconButton>
        </div>
        <div className="flex flex-col gap-4 px-6 py-5">
          <div className="text-[13px] leading-normal text-[#555]">Set a new temporary password for <b>{user.name}</b> ({user.email}). Share it with them securely, and ask them to change it after signing in. This also unlocks the account.</div>
          <Field label="New temporary password" required>
            <TextField type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" autoFocus error={!!error} helperText={error || RULE}
              slotProps={{ htmlInput: { maxLength: 128 } }} />
          </Field>
        </div>
        <div className="flex justify-end gap-2.5 border-t border-[#ececec] px-6 py-4">
          <Button variant="outlined" color="inherit" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={!pw || saving}>{saving ? 'Saving…' : 'Reset password'}</Button>
        </div>
      </form>
    </Dialog>
  );
}
