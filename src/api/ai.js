import client from './client.js';

// POST /ai/chat { message, conversationId?, portfolioId? }
export const chat = ({ message, conversationId, portfolioId }) =>
  client.post('/ai/chat', { message, conversationId, portfolioId });

export const analyzeStock = (symbol) => client.post(`/ai/analyze-stock/${symbol}`);
export const getConversations = () => client.get('/ai/conversations');
