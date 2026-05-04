import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import {
  getPortfolios,
  getPortfolioById,
  createPortfolio,
  updatePortfolio,
  deletePortfolio
} from '../controllers/portfolioController.js';
import {
  getHoldings,
  createHolding,
  updateHolding,
  deleteHolding
} from '../controllers/holdingsController.js';
import {
  getTransactions,
  createTransaction,
  deleteTransaction
} from '../controllers/transactionsController.js';
import {
  createPortfolioSchema,
  updatePortfolioSchema,
  createHoldingSchema,
  updateHoldingSchema,
  createTransactionSchema
} from '../validators/portfolioValidator.js';

const router = express.Router();

// Apply auth middleware to all routes
router.use(authMiddleware);

// Portfolio routes
router.get('/', getPortfolios);
router.post('/', validateRequest(createPortfolioSchema), createPortfolio);
router.get('/:id', getPortfolioById);
router.put('/:id', validateRequest(updatePortfolioSchema), updatePortfolio);
router.delete('/:id', deletePortfolio);

// Holdings routes
router.get('/:portfolioId/holdings', getHoldings);
router.post('/:portfolioId/holdings', validateRequest(createHoldingSchema), createHolding);
router.put('/:portfolioId/holdings/:holdingId', validateRequest(updateHoldingSchema), updateHolding);
router.delete('/:portfolioId/holdings/:holdingId', deleteHolding);

// Transactions routes
router.get('/:portfolioId/transactions', getTransactions);
router.post('/:portfolioId/transactions', validateRequest(createTransactionSchema), createTransaction);
router.delete('/:portfolioId/transactions/:transactionId', deleteTransaction);

export default router;
