import client, { setToken } from './client.js';

// POST /auth/register
export const register = async ({ firstName, lastName, email, password }) => {
  const data = await client.post('/auth/register', { firstName, lastName, email, password });
  if (data?.data?.token) setToken(data.data.token);
  return data;
};

// POST /auth/login
export const login = async ({ email, password }) => {
  const data = await client.post('/auth/login', { email, password });
  if (data?.data?.token) setToken(data.data.token);
  return data;
};

// GET /auth/me
export const getMe = () => client.get('/auth/me');

// POST /auth/logout
export const logout = async () => {
  await client.post('/auth/logout').catch(() => {});
  setToken(null);
};
