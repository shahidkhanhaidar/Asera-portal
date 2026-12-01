export const defaultNotifications = () => ({
  on: true,
  r: [{ k: 'r30', days: 30, on: true }, { k: 'r14', days: 14, on: true }, { k: 'r7', days: 7, on: true }],
  end: true, endOff: 0, grace: true,
  to: ['Tenant admins', 'Account owner'], ch: ['Application alert'], extra: '',
});
