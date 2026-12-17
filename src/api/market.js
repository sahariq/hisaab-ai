import client from './client.js';

export const getKSE100 = () => client.get('/market/kse100');
export const getKMI30 = () => client.get('/market/kmi30');
export const getTopMovers = () => client.get('/market/top-movers');
export const getSectors = () => client.get('/market/sectors');
export const getQuote = (symbol) => client.get(`/market/live/${symbol}`);
export const getHistory = (symbol, days = 30) =>
  client.get(`/market/historical/${symbol}`, { params: { days } });
export const getQuotes = () => client.get('/market/quotes');
// index: 'kse100' | 'kmi30'
export const getIndexHistory = (index, days = 180) =>
  client.get(`/market/index-history/${index}`, { params: { days } });
