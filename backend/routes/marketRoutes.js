/**
 * Market Data Routes - PSX stock market endpoints
 * @module routes/marketRoutes
 */

import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { marketRateLimiter } from '../middleware/rateLimiter.js';
import {
  getLiveStockPrice,
  getKSE100,
  getKMI30,
  getTopMoversList,
  getSectorSummary,
  getHistoricalStockData,
  refreshMarketData,
  getAllMarketData
} from '../controllers/marketController.js';

const router = express.Router();

// All market routes require authentication
router.use(authenticate);
router.use(marketRateLimiter);

/**
 * @route   GET /api/market/live/:symbol
 * @desc    Get live price for a stock
 * @access  Private
 */
router.get('/market/live/:symbol', getLiveStockPrice);

/**
 * @route   GET /api/market/kse100
 * @desc    Get KSE-100 index value
 * @access  Private
 */
router.get('/market/kse100', getKSE100);

/**
 * @route   GET /api/market/kmi30
 * @desc    Get KMI-30 Shariah index value
 * @access  Private
 */
router.get('/market/kmi30', getKMI30);

/**
 * @route   GET /api/market/top-movers
 * @desc    Get top gainers and losers
 * @access  Private
 */
router.get('/market/top-movers', getTopMoversList);

/**
 * @route   GET /api/market/sectors
 * @desc    Get sector performance summary
 * @access  Private
 */
router.get('/market/sectors', getSectorSummary);

/**
 * @route   GET /api/market/historical/:symbol
 * @desc    Get historical prices for a stock
 * @access  Private
 */
router.get('/market/historical/:symbol', getHistoricalStockData);

/**
 * @route   GET /api/market/all
 * @desc    Get all market data at once
 * @access  Private
 */
router.get('/market/all', getAllMarketData);

/**
 * @route   POST /api/market/refresh
 * @desc    Manually refresh market data (admin only)
 * @access  Private/Admin
 */
router.post('/market/refresh', refreshMarketData);

export default router;