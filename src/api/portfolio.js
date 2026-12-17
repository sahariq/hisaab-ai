import client from './client.js';

// ── Portfolios ────────────────────────────────────────────────────────────────
export const getPortfolios = () => client.get('/portfolio');
export const createPortfolio = (body) => client.post('/portfolio', body);
export const getPortfolio = (id) => client.get(`/portfolio/${id}`);
export const updatePortfolio = (id, body) => client.put(`/portfolio/${id}`, body);
export const deletePortfolio = (id) => client.delete(`/portfolio/${id}`);

// ── Holdings (nested under a portfolio) ───────────────────────────────────────
export const getHoldings = (portfolioId) => client.get(`/portfolio/${portfolioId}/holdings`);
export const addHolding = (portfolioId, body) => client.post(`/portfolio/${portfolioId}/holdings`, body);
export const updateHolding = (portfolioId, holdingId, body) =>
  client.put(`/portfolio/${portfolioId}/holdings/${holdingId}`, body);
export const deleteHolding = (portfolioId, holdingId) =>
  client.delete(`/portfolio/${portfolioId}/holdings/${holdingId}`);

// ── Analytics ─────────────────────────────────────────────────────────────────
export const getDashboard = (portfolioId) => client.get(`/visualization/${portfolioId}/dashboard`);
export const getAllocation = (portfolioId) => client.get(`/visualization/${portfolioId}/allocation`);
