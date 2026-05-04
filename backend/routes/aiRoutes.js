import express from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  chatWithAI,
  getConversations,
  getConversationDetail,
  deleteConversation,
  getRateLimitInfo,
  getTokenUsageStatistics,
  analyzeStock,
  checkCompliance,
  calculatePurification
} from '../controllers/aiController.js';

const router = express.Router();

// All AI routes require authentication
router.use(authenticate);

// Chat endpoint
router.post('/chat', chatWithAI);

// Conversation management
router.get('/conversations', getConversations);
router.get('/conversations/:conversationId', getConversationDetail);
router.delete('/conversations/:conversationId', deleteConversation);

// Rate limit and usage info
router.get('/rate-limit', getRateLimitInfo);
router.get('/token-usage', getTokenUsageStatistics);

// Specific analysis endpoints
router.post('/analyze-stock/:symbol', analyzeStock);
router.post('/check-compliance/:portfolioId', checkCompliance);
router.post('/calculate-purification/:portfolioId', calculatePurification);

export default router;
