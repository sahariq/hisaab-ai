import client from './client.js';

// ── Portfolios ────────────────────────────────────────────────────────────────
// GET /portfolio
export const getPortfolios = () => client.get('/portfolio');

// POST /portfolio
export const createPortfolio = (body) => client.post('/portfolio', body);

// GET /portfolio/:id
export const getPortfolio = (id) => client.get(`/portfolio/${id}`);

// PUT /portfolio/:id
export const updatePortfolio = (id, body) => client.put(`/portfolio/${id}`, body);

// DELETE /portfolio/:id
export const deletePortfolio = (id) => client.delete(`/portfolio/${id}`);

// GET /portfolio/:id/summary
export const getPortfolioSummary = (id) => client.get(`/portfolio/${id}/summary`);

// ── Holdings ──────────────────────────────────────────────────────────────────
// GET /holdings?portfolioId=:id
export const getHoldings = (portfolioId) =>
  client.get('/holdings', { params: { portfolioId } });

// POST /holdings
export const addHolding = (body) => client.post('/holdings', body);

// PUT /holdings/:id
export const updateHolding = (id, body) => client.put(`/holdings/${id}`, body);

// DELETE /holdings/:id
export const deleteHolding = (id) => client.delete(`/holdings/${id}`);
