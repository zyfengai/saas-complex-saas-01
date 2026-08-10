// API client with token auth; emits 'pin-required' event on HTTP 428.
const TOKEN_KEY = 'pl_token';
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

async function request(path, { method = 'GET', body, formData } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`/api${path}`, {
    method, headers,
    body: formData ? formData : body !== undefined ? JSON.stringify(body) : undefined
  });
  if (res.status === 428) {
    window.dispatchEvent(new CustomEvent('pin-required'));
    throw Object.assign(new Error('PIN required'), { status: 428 });
  }
  if (res.status === 401) {
    setToken(null);
    window.dispatchEvent(new CustomEvent('session-expired'));
    throw Object.assign(new Error('Session expired'), { status: 401 });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.message || data.error || 'Request failed'), { status: res.status, data });
  return data;
}

export const api = {
  get: (p) => request(p),
  post: (p, body) => request(p, { method: 'POST', body }),
  put: (p, body) => request(p, { method: 'PUT', body }),
  del: (p) => request(p, { method: 'DELETE' }),
  upload: (p, formData) => request(p, { method: 'POST', formData })
};
