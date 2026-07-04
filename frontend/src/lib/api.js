const BASE = '/api';

function getToken() {
  return localStorage.getItem('hrms_token');
}

async function request(path, { method = 'GET', body, isForm } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!isForm) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined
  });

  let data = null;
  try { data = await res.json(); } catch { /* no body */ }

  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  signup: (payload) => request('/auth/signup', { method: 'POST', body: payload }),
  signin: (payload) => request('/auth/signin', { method: 'POST', body: payload }),
  me: () => request('/auth/me'),
  changePassword: (payload) => request('/auth/change-password', { method: 'POST', body: payload }),

  employees: () => request('/employees'),
  employee: (id) => request(`/employees/${id}`),
  createEmployee: (payload) => request('/employees', { method: 'POST', body: payload }),
  updateEmployee: (id, payload) => request(`/employees/${id}`, { method: 'PUT', body: payload }),
  updateSalary: (id, payload) => request(`/employees/${id}/salary`, { method: 'PUT', body: payload }),

  checkIn: () => request('/attendance/check-in', { method: 'POST' }),
  checkOut: () => request('/attendance/check-out', { method: 'POST' }),
  attendanceToday: () => request('/attendance/today'),
  attendanceList: (params = {}) => request(`/attendance?${new URLSearchParams(params)}`),
  attendanceDay: (date) => request(`/attendance/day/${date}`),

  leaveBalances: (userId) => request(`/leave/balances${userId ? `?userId=${userId}` : ''}`),
  applyLeave: (payload) => request('/leave', { method: 'POST', body: payload }),
  leaveList: (params = {}) => request(`/leave?${new URLSearchParams(params)}`),
  leaveDecision: (id, payload) => request(`/leave/${id}/decision`, { method: 'PUT', body: payload }),

  salary: (userId) => request(`/salary/${userId}`),
  payroll: () => request('/salary'),

  upload: (file) => {
    const form = new FormData();
    form.append('file', file);
    return request('/upload', { method: 'POST', body: form, isForm: true });
  }
};

export function setToken(token) {
  if (token) localStorage.setItem('hrms_token', token);
  else localStorage.removeItem('hrms_token');
}
export { getToken };
