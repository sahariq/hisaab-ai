import client from './client.js';

// POST /ai/chat  { message, conversationHistory?: [] }
export const chat = (message, conversationHistory = []) =>
  client.post('/ai/chat', { message, conversationHistory });

// GET /ai/insights/:portfolioId
export const getInsights = (portfolioId) => client.get(`/ai/insights/${portfolioId}`);

// GET /ai/recommendations/:portfolioId
export const getRecommendations = (portfolioId) =>
  client.get(`/ai/recommendations/${portfolioId}`);

// POST /ai/analyze  { symbol }
export const analyzeStock = (symbol) => client.post('/ai/analyze', { symbol });
