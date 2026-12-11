// Talks only to this app's own backend (/api). n8n URLs and credentials never reach the browser.

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

async function request(path, { method = 'GET', json, formData, signal } = {}) {
  const headers = { 'X-Requested-With': 'workflow-hub', Accept: 'application/json' };
  let body;
  if (json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(json);
  } else if (formData) {
    body = formData;
  }

  let res;
  try {
    res = await fetch(path, { method, headers, body, signal, credentials: 'same-origin' });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Cannot reach the server. Check your connection.', 0, null);
  }

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text.slice(0, 300) };
    }
  }
  if (res.status === 401 && !path.startsWith('/api/auth/')) onUnauthorized();
  // A failed workflow in sync mode comes back as 502 with the execution record.
  if (!res.ok && !(res.status === 502 && data?.execution)) {
    throw new ApiError(data?.error || `Request failed (${res.status})`, res.status, data);
  }
  return data;
}

function hasFiles(values) {
  return Object.values(values).some((v) => v instanceof File || (Array.isArray(v) && v.some((x) => x instanceof File)));
}

export const api = {
  me: () => request('/api/auth/me'),
  login: (username, password, code) => request('/api/auth/login', { method: 'POST', json: { username, password, ...(code ? { code } : {}) } }),
  registerStart: (fields) => request('/api/auth/register/start', { method: 'POST', json: fields }),
  registerVerify: (email, code) => request('/api/auth/register/verify', { method: 'POST', json: { email, code } }),
  forgotStart: (identifier) => request('/api/auth/forgot/start', { method: 'POST', json: { identifier } }),
  forgotVerify: (identifier, code) => request('/api/auth/forgot/verify', { method: 'POST', json: { identifier, code } }),
  forgotReset: (resetToken, newPassword) => request('/api/auth/forgot/reset', { method: 'POST', json: { resetToken, newPassword } }),
  uploadAvatar: (image) => request('/api/account/avatar', { method: 'PUT', json: { image } }),
  removeAvatar: () => request('/api/account/avatar', { method: 'DELETE' }),
  account: () => request('/api/account'),
  updateAccount: (fields) => request('/api/account', { method: 'PUT', json: fields }),
  changePassword: (currentPassword, newPassword) => request('/api/account/password', { method: 'POST', json: { currentPassword, newPassword } }),
  setup2fa: () => request('/api/account/2fa/setup', { method: 'POST', json: {} }),
  enable2fa: (code) => request('/api/account/2fa/enable', { method: 'POST', json: { code } }),
  disable2fa: (password) => request('/api/account/2fa/disable', { method: 'POST', json: { password } }),
  signoutAll: () => request('/api/account/signout-all', { method: 'POST', json: {} }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  stats: () => request('/api/stats'),
  systems: () => request('/api/systems').then((d) => d.systems),
  system: (id) => request(`/api/systems/${encodeURIComponent(id)}`).then((d) => d.system),
  execution: (id, signal) => request(`/api/executions/${encodeURIComponent(id)}`, { signal }).then((d) => d.execution),

  /** Starts a run in async mode; returns the pending execution record. */
  run(systemId, values) {
    return send(`/api/workflows/${encodeURIComponent(systemId)}/run?mode=async`, values);
  },

  /** Answers the next page of a multi-page n8n form. */
  continue(executionId, values) {
    return send(`/api/executions/${encodeURIComponent(executionId)}/continue?mode=async`, values);
  },
};

function send(url, values) {
  if (!hasFiles(values)) {
    return request(url, { method: 'POST', json: { inputs: values } }).then((d) => d.execution);
  }
  const form = new FormData();
  for (const [key, value] of Object.entries(values)) {
    const list = Array.isArray(value) ? value : [value];
    if (list.some((x) => x instanceof File)) list.forEach((f) => form.append(key, f, f.name));
    else form.append(key, typeof value === 'string' ? value : JSON.stringify(value));
  }
  return request(url, { method: 'POST', formData: form }).then((d) => d.execution);
}
