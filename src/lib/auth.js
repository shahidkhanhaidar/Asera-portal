// The session lives in sessionStorage: it survives a page refresh but is cleared when the tab is closed.
const KEY = 'asera.session';

export const getSession = () => {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (s && new Date(s.expiresAt).getTime() > Date.now()) return s;
    sessionStorage.removeItem(KEY);
  } catch { /* storage unavailable or corrupt */ }
  return null;
};
export const getToken = () => getSession()?.token || null;
export const saveSession = (s) => { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } };
export const clearSession = () => { try { sessionStorage.removeItem(KEY); } catch { /* ignore */ } };
// Admins can change things; viewers can only read. The server enforces this too, so this only hides controls.
export const canEdit = () => getSession()?.user?.role === 'Admin';
export const UNAUTHORIZED_EVENT = 'asera:unauthorized';
