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
 * @route   GET /api/export/portfolio/:id/csv
 * @desc    Generate CSV export token
 * @access  Private
 */
router.get('/portfolio/:id/csv', generateCSVExportToken);

/**
 * @route   GET /api/export/portfolio/:id/pdf
 * @desc    Generate PDF export token
 * @access  Private
 */
router.get('/portfolio/:id/pdf', generatePDFExportToken);

/**
 * @route   GET /api/export/portfolio/:id/preview
 * @desc    Get export preview data
 * @access  Private
 */
router.get('/portfolio/:id/preview', getExportPreview);

/**
 * @route   GET /api/export/portfolio/:id/history
 * @desc    Get export history
 * @access  Private
 */
router.get('/portfolio/:id/history', getExportHistory);

/**
 * @route   POST /api/export/portfolio/:id/send-email
 * @desc    Send export via email
 * @access  Private
 */
router.post('/portfolio/:id/send-email', sendExportByEmail);

/**
 * @route   GET /api/export/download/:token
 * @desc    Download exported file
 * @access  Public (token-based)
 */
router.get('/download/:token', downloadExport);

/**
 * @route   GET /api/export/stats
 * @desc    Get export statistics
 * @access  Private
 */
router.get('/stats', getExportStatistics);

export default router;