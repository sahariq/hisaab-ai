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
 * @route   GET /api/purification
 * @desc    Calculate purification amount
 * @access  Private
 */
router.get('/', calculatePurification);

/**
 * @route   POST /api/purification/record
 * @desc    Save purification record
 * @access  Private
 */
router.post('/record', recordPurification);

/**
 * @route   GET /api/purification/certificate/:id
 * @desc    Get purification certificate
 * @access  Private
 */
router.get('/certificate/:id', getPurificationCertificate);

/**
 * @route   GET /api/purification/history
 * @desc    Get purification history
 * @access  Private
 */
router.get('/history', getPurificationHistoryList);

/**
 * @route   GET /api/purification/due
 * @desc    Check if purification is due
 * @access  Private
 */
router.get('/due', checkPurificationDueStatus);

/**
 * @route   GET /api/purification/charities
 * @desc    Get recommended charities
 * @access  Private
 */
router.get('/charities', getCharityList);

export default router;