import client from './client.js';

// GET /purification/calculate/:portfolioId
export const calculate = (portfolioId) =>
  client.get(`/purification/calculate/${portfolioId}`);

// GET /purification/history/:portfolioId
export const getHistory = (portfolioId) =>
  client.get(`/purification/history/${portfolioId}`);

// POST /purification/record  { portfolioId, amount, notes }
export const recordPayment = (body) => client.post('/purification/record', body);
