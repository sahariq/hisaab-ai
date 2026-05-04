import express from 'express';
import { authMiddleware, optionalAuth } from '../middleware/auth.js';
import {
  checkStockCompliance,
  checkPortfolioCompliance,
  getComplianceHistory,
  getAllCompliantStocks
} from '../controllers/shariahController.js';

const router = express.Router();

// Public endpoints (no auth required)
router.get('/check/:symbol', checkStockCompliance);
router.get('/stocks/compliant', getAllCompliantStocks);
router.get('/history/:symbol', getComplianceHistory);

// Protected endpoints (auth required)
router.get('/portfolio/:portfolioId', authMiddleware, checkPortfolioCompliance);

export default router;
