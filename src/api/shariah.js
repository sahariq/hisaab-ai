import client from './client.js';

export const checkSymbol = (symbol) => client.get(`/shariah/check/${symbol}`);
export const getCompliantStocks = () => client.get('/shariah/stocks/compliant');
export const portfolioCompliance = (portfolioId) => client.get(`/shariah/portfolio/${portfolioId}`);
