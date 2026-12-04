import { getToken, clearSession, UNAUTHORIZED_EVENT } from './auth';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5086';

export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message);
    this.status = status;
    this.fields = fields || {};
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };
  let res;
  try {
    res = await fetch(`${BASE}${path}`, { ...options, headers });
  } catch {
    throw new ApiError('Cannot reach the server. Check that the backend is running.', 0);
  }
  if (res.ok) return res.status === 204 ? null : res.json();
  let body = null;
  try { body = await res.json(); } catch { /* no body */ }
  if (res.status === 401 && !path.startsWith('/api/auth/login')) {
    clearSession();
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    throw new ApiError('Your session has expired. Please sign in again.', 401);
  }
  if (res.status === 403) throw new ApiError('You do not have permission to do that.', 403);
  const fields = body?.errors || {};
  const first = Object.values(fields).flat()[0];
  throw new ApiError(first || body?.title || `Request failed (${res.status})`, res.status, fields);
}

export const authApi = {
  changePassword: (currentPassword, newPassword) => request('/api/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }),
  login: (email, password) => request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
};

// Backend shape <-> shape the screens already use.
const fromNotifications = (n) => ({
  on: n.enabled,
  r: n.reminders.map((r) => ({ k: `r${r.days}`, days: r.days, on: r.enabled })),
  end: n.notifyOnEndDate, endOff: n.endDateOffsetDays, grace: n.notifyOnGraceEnd,
  to: n.recipients, ch: n.channels, extra: n.extraEmails,
});
const toNotifications = (n) => ({
  enabled: n.on,
  reminders: n.r.map((r) => ({ days: +r.days, enabled: r.on })),
  notifyOnEndDate: n.end, endDateOffsetDays: +n.endOff || 0, notifyOnGraceEnd: n.grace,
  recipients: n.to, channels: n.ch, extraEmails: n.extra || '',
});

export const fromApi = (t) => ({
  id: t.id, name: t.name, domain: t.domain, sub: t.subscriptionNumber, status: t.status,
  start: t.startDate, end: t.endDate, grace: t.graceDays, corp: t.corporate, pk: t.packages,
  fax: t.faxEnabled ? 'Concord Fax' : '', faxUrl: t.faxUrl, faxUser: t.faxUserName, faxPass: '', faxNum: t.faxNumber,
  hl7: t.hl7MessageType, pacs: t.pacsName, n: fromNotifications(t.notifications),
});

const toCreateBody = (f) => ({
  name: f.name.trim(), domain: f.domain.trim(), corporate: f.corp,
  faxEnabled: f.faxOn, faxUrl: f.faxUrl, faxUserName: f.faxUser.trim(), faxPassword: f.faxPass, faxNumber: f.faxNum.trim(),
  hl7Enabled: f.hl7On, hl7MessageType: f.hl7, pacsEnabled: f.pacsOn, pacsName: f.pacs.trim(),
  status: f.status, startDate: f.start, endDate: f.end, graceDays: +f.grace || 0, packages: f.pk,
  notifications: toNotifications(f.n),
});
const toUpdateBody = (f) => ({
  status: f.status, startDate: f.start, endDate: f.end, graceDays: +f.grace || 0, packages: f.pk,
  notifications: toNotifications(f.n),
});

export const tenantsApi = {
  list: async () => (await request('/api/tenants')).map(fromApi),
  create: async (f) => fromApi(await request('/api/tenants', { method: 'POST', body: JSON.stringify(toCreateBody(f)) })),
  update: async (id, f) => fromApi(await request(`/api/tenants/${id}/subscription`, { method: 'PUT', body: JSON.stringify(toUpdateBody(f)) })),
  cancel: async (id) => fromApi(await request(`/api/tenants/${id}/cancel`, { method: 'POST' })),
};

// SQLite returns timestamps without a zone; they are UTC.
const asUtc = (s) => (s && !/[zZ]$|[+-]\d\d:\d\d$/.test(s) ? `${s}Z` : s);
const stamp = (s) => {
  const d = new Date(asUtc(s)), p = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
const fromRun = (r) => ({
  id: r.id, date: stamp(r.createdAt), tenant: r.tenant, pro: r.isProspect, model: r.model, mv: r.modelVersion,
  by: r.runBy, status: r.status, reason: r.failureReason, cost: r.subscriptionCost, file: r.fileName,
});

export const costsApi = {
  get: () => request('/api/cpt-costs'),
  impact: (changes) => request('/api/cpt-costs/impact', { method: 'POST', body: JSON.stringify({ changes }) }),
  save: (changes) => request('/api/cpt-costs', { method: 'PUT', body: JSON.stringify({ changes }) }),
};

export const impactApi = {
  models: async () => (await request('/api/impact/models')).map((m) => [m.name, m.version]),
  tenants: async () => (await request('/api/impact/tenants')).map((t) => [t.name, t.kind]),
  runs: async () => (await request('/api/impact/runs')).map(fromRun),
  results: (id) => request(`/api/impact/runs/${id}/results`),
  importRun: async ({ tenant, model, cost, raw }) => {
    const fd = new FormData();
    fd.append('tenant', tenant); fd.append('model', model); fd.append('subscriptionCost', String(cost)); fd.append('file', raw);
    return fromRun(await request('/api/impact/runs', { method: 'POST', body: fd, headers: {} }));
  },
  rerun: async (id, model) => fromRun(await request(`/api/impact/runs/${id}/rerun`, { method: 'POST', body: JSON.stringify({ model }) })),
};

const qs = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== '' && v != null)).toString();
export const opsApi = {
  tenants: () => request('/api/operational-usage/tenants'),
  filters: (tenant) => request(`/api/operational-usage/filters?${qs({ tenant })}`),
  visits: (p) => request(`/api/operational-usage/visits?${qs(p)}`),
};

export const icApi = {
  options: () => request('/api/ic-metrics/options'),
  metrics: ({ tenants, date, segment, study }) => {
    const p = new URLSearchParams({ period: date, segment });
    tenants.forEach((t) => p.append('tenants', t));
    study.forEach((s) => p.append('studies', s));
    return request(`/api/ic-metrics?${p}`);
  },
};

export const usersApi = {
  list: () => request('/api/users'),
  create: (u) => request('/api/users', { method: 'POST', body: JSON.stringify(u) }),
  update: (id, u) => request(`/api/users/${id}`, { method: 'PUT', body: JSON.stringify(u) }),
  resetPassword: (id, password) => request(`/api/users/${id}/reset-password`, { method: 'POST', body: JSON.stringify({ password }) }),
  unlock: (id) => request(`/api/users/${id}/unlock`, { method: 'POST' }),
};
