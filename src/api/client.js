// Central Axios client — all frontend API calls go through here.
import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const client = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Token helpers ─────────────────────────────────────────────────────────────
const TOKEN_KEY = 'hisaab_token';

export const setToken = (token) => {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
    client.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    localStorage.removeItem(TOKEN_KEY);
    delete client.defaults.headers.common['Authorization'];
  }
};

export const getToken = () => localStorage.getItem(TOKEN_KEY);

// Restore token on page reload
const stored = getToken();
if (stored) {
  client.defaults.headers.common['Authorization'] = `Bearer ${stored}`;
}

// ── Request interceptor ───────────────────────────────────────────────────────
client.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token && !config.headers['Authorization']) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response interceptor ──────────────────────────────────────────────────────
client.interceptors.response.use(
  (response) => response.data,
  (error) => {
    // Expired/invalid session: clear it and send the user to login
    // (but not for the login request itself, which should just show its error).
    const isAuthAttempt = /\/auth\/(login|register)$/.test(error.config?.url || '');
    if (error.response?.status === 401 && !isAuthAttempt) {
      setToken(null);
      if (window.location.pathname !== '/login') window.location.assign('/login');
    }

    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'Something went wrong';

    return Promise.reject(new Error(message));
  }
);

export default client;
