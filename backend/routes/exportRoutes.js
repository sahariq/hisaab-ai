import express from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  generateCSVExportToken,
  generatePDFExportToken,
  downloadExport,
  getExportPreview,
  getExportHistory,
  sendExportByEmail,
  getExportStatistics
} from '../controllers/exportController.js';

const router = express.Router();

// All export routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/portfolio/:id/export/csv
 * @desc    Generate CSV export token
 * @access  Private
 */
router.get('/portfolio/:id/export/csv', generateCSVExportToken);

/**
 * @route   GET /api/portfolio/:id/export/pdf
 * @desc    Generate PDF export token
 * @access  Private
 */
router.get('/portfolio/:id/export/pdf', generatePDFExportToken);

/**
 * @route   GET /api/portfolio/:id/export/preview
 * @desc    Get export preview data
 * @access  Private
 */
router.get('/portfolio/:id/export/preview', getExportPreview);

/**
 * @route   GET /api/portfolio/:id/export/history
 * @desc    Get export history
 * @access  Private
 */
router.get('/portfolio/:id/export/history', getExportHistory);

/**
 * @route   POST /api/portfolio/:id/export/send-email
 * @desc    Send export via email
 * @access  Private
 */
router.post('/portfolio/:id/export/send-email', sendExportByEmail);

/**
 * @route   GET /api/export/download/:token
 * @desc    Download exported file
 * @access  Public (token-based)
 */
router.get('/export/download/:token', downloadExport);

/**
 * @route   GET /api/export/stats
 * @desc    Get export statistics
 * @access  Private
 */
router.get('/export/stats', getExportStatistics);

export default router;