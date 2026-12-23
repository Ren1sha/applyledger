const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(status, message, code = 'API_ERROR', details = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function buildQuery(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

async function request(path, options = {}) {
  const isJsonBody = options.body && typeof options.body === 'object' && !(options.body instanceof FormData);

  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...options,
    headers: {
      ...(isJsonBody ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
    body: isJsonBody ? JSON.stringify(options.body) : options.body,
  });

  if (response.status === 204) return null;

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const err = payload?.error;
    throw new ApiError(
      response.status,
      err?.message || `Request failed (${response.status})`,
      err?.code || 'REQUEST_FAILED',
      Array.isArray(err?.details) ? err.details : []
    );
  }

  return payload;
}

export const api = {
  auth: {
    me: () => request('/api/auth/me'),
    register: (body) => request('/api/auth/register', { method: 'POST', body }),
    login: (body) => request('/api/auth/login', { method: 'POST', body }),
    demo: () => request('/api/auth/demo', { method: 'POST' }),
    logout: () => request('/api/auth/logout', { method: 'POST' }),
    updateProfile: (body) => request('/api/auth/profile', { method: 'PATCH', body }),
  },
  applications: {
    list: (params) => request(`/api/applications${buildQuery(params)}`),
    stats: () => request('/api/applications/stats'),
    get: (id) => request(`/api/applications/${id}`),
    create: (body) => request('/api/applications', { method: 'POST', body }),
    update: (id, body) => request(`/api/applications/${id}`, { method: 'PATCH', body }),
    updateStatus: (id, status) =>
      request(`/api/applications/${id}/status`, { method: 'PATCH', body: { status } }),
    remove: (id) => request(`/api/applications/${id}`, { method: 'DELETE' }),
    addInterview: (id, body) =>
      request(`/api/applications/${id}/interviews`, { method: 'POST', body }),
    updateInterview: (id, interviewId, body) =>
      request(`/api/applications/${id}/interviews/${interviewId}`, { method: 'PATCH', body }),
    removeInterview: (id, interviewId) =>
      request(`/api/applications/${id}/interviews/${interviewId}`, { method: 'DELETE' }),
    addNote: (id, message) =>
      request(`/api/applications/${id}/notes`, { method: 'POST', body: { message } }),
    exportUrl: (params) => `${API_BASE}/api/applications/export${buildQuery(params)}`,
  },
};
