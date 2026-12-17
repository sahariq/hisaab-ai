import client from './client.js';

export const calculate = (portfolioId, year) =>
  client.get('/purification', { params: { portfolioId, year } });
export const getDue = () => client.get('/purification/due');
export const getHistory = () => client.get('/purification/history');
export const getCharities = () => client.get('/purification/charities');
// body: { portfolioId, year, charityName, receiptNumber, notes }
export const recordPayment = (body) => client.post('/purification/record', body);
