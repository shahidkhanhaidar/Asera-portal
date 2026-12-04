import React, { useState } from 'react';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Alert from '@mui/material/Alert';
import Field from '../components/Field';
import { authApi } from '../lib/api';
import { saveSession } from '../lib/auth';

export default function LoginPage({ onSignedIn, notice }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const ok = email.trim() && password;

  const submit = async (e) => {
    e.preventDefault();
    if (!ok || busy) return;
    setBusy(true); setError('');
    try {
      const s = await authApi.login(email.trim(), password);
      saveSession(s);
      onSignedIn(s);
    } catch (err) {
      setError(err.message);
      setPassword('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-screen items-center justify-center bg-canvas px-4">
      <form onSubmit={submit} className="w-full max-w-[380px] rounded-[14px] border border-line bg-white p-8 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-[38px] w-[38px] items-center justify-center rounded-full bg-ink text-sm font-semibold text-white">as</div>
          <div>
            <div className="text-[19px] font-semibold tracking-tight">Sign in</div>
            <div className="text-[13px] text-muted">Asera admin portal</div>
          </div>
        </div>
        {(error || notice) && <Alert severity={error ? 'error' : 'info'} sx={{ mb: 2 }}>{error || notice}</Alert>}
        <div className="flex flex-col gap-3.5">
          <Field label="Email" required>
            <TextField type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" autoFocus
              slotProps={{ htmlInput: { maxLength: 254 } }} />
          </Field>
          <Field label="Password" required>
            <TextField type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password"
              slotProps={{ htmlInput: { maxLength: 128 } }} />
          </Field>
          <Button type="submit" variant="contained" disabled={!ok || busy} sx={{ height: 40, mt: 0.5 }}>{busy ? 'Signing in…' : 'Sign in'}</Button>
        </div>
      </form>
    </div>
  );
}
