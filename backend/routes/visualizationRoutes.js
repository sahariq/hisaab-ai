import express from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  getPortfolioPerformance,
  getPortfolioAllocation,
  getShariahBreakdown,
  getTopHoldings,
  getPortfolioStatistics,
  getRiskMetrics,
  getPortfolioDashboard,
  getPortfolioComparison
} from '../controllers/visualizationController.js';

const router = express.Router();

// All visualization routes require authentication
router.use(authenticate);

// Performance and allocation endpoints
router.get('/:id/performance', getPortfolioPerformance);
router.get('/:id/allocation', getPortfolioAllocation);
router.get('/:id/shariah-breakdown', getShariahBreakdown);
router.get('/:id/top-holdings', getTopHoldings);

// Statistics and metrics endpoints
router.get('/:id/statistics', getPortfolioStatistics);
router.get('/:id/risk-metrics', getRiskMetrics);

// Dashboard and comparison endpoints
router.get('/:id/dashboard', getPortfolioDashboard);
router.get('/:id/comparison', getPortfolioComparison);

export default router;
