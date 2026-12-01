import React, { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import Field from './Field';
import { authApi } from '../lib/api';

const RULE = 'At least 10 characters with an upper-case letter, a lower-case letter and a digit.';

export default function ChangePasswordDialog({ onClose, onDone }) {
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (next !== again) return setErrors({ again: 'The two new passwords do not match' });
    setBusy(true); setErrors({});
    try {
      await authApi.changePassword(cur, next);
      onDone();
    } catch (err) {
      const f = err.fields || {};
      setErrors({ cur: f.currentPassword?.[0], next: f.newPassword?.[0], general: !f.currentPassword && !f.newPassword ? err.message : '' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={onClose} slotProps={{ paper: { style: { width: 440, maxWidth: '100%', borderRadius: 16 } } }}>
      <form onSubmit={submit}>
        <div className="flex items-center justify-between border-b border-[#ececec] px-6 py-5">
          <div className="text-lg font-semibold">Change password</div>
          <IconButton size="small" onClick={onClose} aria-label="Close"><CloseIcon /></IconButton>
        </div>
        <div className="flex flex-col gap-4 px-6 py-5">
          {errors.general && <div className="text-[13px] text-[#c0392b]">{errors.general}</div>}
          <Field label="Current password" required>
            <TextField type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" autoFocus error={!!errors.cur} helperText={errors.cur} />
          </Field>
          <Field label="New password" required>
            <TextField type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" error={!!errors.next} helperText={errors.next || RULE} />
          </Field>
          <Field label="Repeat new password" required>
            <TextField type="password" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" error={!!errors.again} helperText={errors.again} />
          </Field>
        </div>
        <div className="flex justify-end gap-2.5 border-t border-[#ececec] px-6 py-4">
          <Button variant="outlined" color="inherit" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={!cur || !next || !again || busy}>{busy ? 'Saving…' : 'Change password'}</Button>
        </div>
      </form>
    </Dialog>
  );
}
