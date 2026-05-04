import client from './client.js';

// GET /shariah/check/:symbol
export const checkSymbol = (symbol) => client.get(`/shariah/check/${symbol}`);

// POST /shariah/check-bulk  { symbols: ['MARI', 'ENGRO'] }
export const checkBulk = (symbols) => client.post('/shariah/check-bulk', { symbols });

// GET /shariah/portfolio/:portfolioId
export const portfolioCompliance = (portfolioId) =>
  client.get(`/shariah/portfolio/${portfolioId}`);

// GET /shariah/categories
export const getCategories = () => client.get('/shariah/categories');
