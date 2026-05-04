/**
 * Purification Routes - Shariah purification endpoints
 * @module routes/purificationRoutes
 */

import express from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  calculatePurification,
  recordPurification,
  getPurificationCertificate,
  getPurificationHistoryList,
  checkPurificationDueStatus,
  getCharityList
} from '../controllers/purificationController.js';

const router = express.Router();

router.use(authenticate);

/**
 * @route   GET /api/shariah/purify
 * @desc    Calculate purification amount
 * @access  Private
 */
router.get('/shariah/purify', calculatePurification);

/**
 * @route   POST /api/shariah/purify/record
 * @desc    Save purification record
 * @access  Private
 */
router.post('/shariah/purify/record', recordPurification);

/**
 * @route   GET /api/shariah/purify/certificate/:id
 * @desc    Get purification certificate
 * @access  Private
 */
router.get('/shariah/purify/certificate/:id', getPurificationCertificate);

/**
 * @route   GET /api/shariah/purify/history
 * @desc    Get purification history
 * @access  Private
 */
router.get('/shariah/purify/history', getPurificationHistoryList);

/**
 * @route   GET /api/shariah/purify/due
 * @desc    Check if purification is due
 * @access  Private
 */
router.get('/shariah/purify/due', checkPurificationDueStatus);

/**
 * @route   GET /api/shariah/purify/charities
 * @desc    Get recommended charities
 * @access  Private
 */
router.get('/shariah/purify/charities', getCharityList);

export default router;