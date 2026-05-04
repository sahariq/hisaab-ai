import client from './client.js';

// GET /market/quote/:symbol
export const getQuote = (symbol) => client.get(`/market/quote/${symbol}`);

// GET /market/quotes?symbols=MARI,ENGRO,...
export const getBulkQuotes = (symbols) =>
  client.get('/market/quotes', { params: { symbols: symbols.join(',') } });

// GET /market/search?q=:query
export const searchSymbol = (q) => client.get('/market/search', { params: { q } });

// GET /market/top-movers
export const getTopMovers = () => client.get('/market/top-movers');

// GET /market/indices
export const getIndices = () => client.get('/market/indices');

// GET /market/history/:symbol?period=1m
export const getHistory = (symbol, period = '1m') =>
  client.get(`/market/history/${symbol}`, { params: { period } });
