/**
 * Performance Routes - Portfolio chart and statistics endpoints
 * @module routes/performanceRoutes
 */

import express from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  getPortfolioPerformance,
  getPortfolioAllocation,
  getBenchmark,
  getPortfolioStatistics
} from '../controllers/performanceController.js';

const router = express.Router();

router.use(authenticate);

/**
 * @route   GET /api/portfolio/:id/performance
 * @desc    Get portfolio performance data for charts
 * @access  Private
 */
router.get('/portfolio/:id/performance', getPortfolioPerformance);

/**
 * @route   GET /api/portfolio/:id/allocation
 * @desc    Get portfolio allocation by sector
 * @access  Private
 */
router.get('/portfolio/:id/allocation', getPortfolioAllocation);

/**
 * @route   GET /api/portfolio/:id/benchmark
 * @desc    Compare portfolio against benchmark
 * @access  Private
 */
router.get('/portfolio/:id/benchmark', getBenchmark);

/**
 * @route   GET /api/portfolio/:id/stats
 * @desc    Get portfolio statistics summary
 * @access  Private
 */
router.get('/portfolio/:id/stats', getPortfolioStatistics);

export default router;