const PRODUCTION_API_URL = 'https://local-service-marketplace-1lin.onrender.com/api';

function resolveApiBaseUrl() {
  if (typeof window === 'undefined') return '/api';
  if (window.API_BASE_URL) return window.API_BASE_URL.replace(/\/$/, '');

  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL.replace(/\/$/, '');
  }

  const customOverride = localStorage.getItem('lf_api_url');
  if (customOverride && customOverride.trim() !== '') {
    return customOverride.trim().replace(/\/$/, '');
  }

  const host = window.location.hostname;
  const isLocal = host === 'localhost' || host === '127.0.0.1' || window.location.protocol === 'file:';

  if (isLocal) {
    // Both Vite dev server (proxy '/api' -> 127.0.0.1:5000) and Express (port 5000) handle '/api' directly
    if (window.location.port === '5000' || window.location.port === '5173') {
      return '/api';
    }
    return 'http://127.0.0.1:5000/api';
  }

  if (host.endsWith('onrender.com') || host === 'local-service-marketplace-1lin.onrender.com') {
    return `${window.location.origin}/api`;
  }

  return PRODUCTION_API_URL;
}

export const API_BASE_URL = resolveApiBaseUrl();

export function getToken() {
  return localStorage.getItem('lf_token') || null;
}

export function setAuthSession(token, user) {
  if (token) localStorage.setItem('lf_token', token);
  if (user) {
    localStorage.setItem('lf_user', JSON.stringify(user));
    localStorage.setItem('lf_current_user', JSON.stringify(user));
  }
}

export function clearAuthSession() {
  localStorage.removeItem('lf_token');
  localStorage.removeItem('lf_user');
  localStorage.removeItem('lf_current_user');
}

export async function request(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token && !token.startsWith('session-')) {
    headers.Authorization = `Bearer ${token}`;
  }

  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${normalizedEndpoint}`;

  try {
    const res = await fetch(url, {
      ...options,
      headers,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || `API Error: ${res.status}`);
    }
    return data;
  } catch (err) {
    if (err.message === 'Failed to fetch' || err.name === 'TypeError') {
      throw new Error('Cannot connect to the LocalFix backend server. Please check your internet connection.');
    }
    throw err;
  }
}

export const api = {
  baseUrl: API_BASE_URL,
  getToken,
  setSession: setAuthSession,
  clearSession: clearAuthSession,
  get: (ep) => request(ep, { method: 'GET' }),
  post: (ep, body) => request(ep, { method: 'POST', body: JSON.stringify(body) }),
  put: (ep, body) => request(ep, { method: 'PUT', body: JSON.stringify(body) }),
  delete: (ep) => request(ep, { method: 'DELETE' }),
};

export default api;
