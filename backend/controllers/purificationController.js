/**
 * Purification Controller - Handles purification calculations and certificates
 * @module controllers/purificationController
 */

import {
  calculatePortfolioPurification,
  savePurificationRecord,
  generatePurificationCertificate,
  getPurificationHistory,
  checkPurificationDue,
  getCharityRecommendations
} from '../services/purificationCalculator.js';
import { pool } from '../config/database.js';
import logger from '../utils/logger.js';

/**
 * GET /api/purification
 * Calculate purification amount for a portfolio
 */
export const calculatePurification = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { portfolioId, year } = req.query;
    
    // Verify portfolio ownership
    const portfolioCheck = await pool.query(
      'SELECT id FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false',
      [portfolioId, userId]
    );
    
    if (portfolioCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }
    
    const targetYear = year ? parseInt(year) : new Date().getFullYear();
    const purification = await calculatePortfolioPurification(portfolioId, targetYear);
    
    res.status(200).json({
      success: true,
      data: purification
    });
  } catch (error) {
    logger.error('Calculate purification error:', error);
    res.status(500).json({
      success: false,
      message: 'Error calculating purification'
    });
  }
};

/**
 * POST /api/purification/record
 * Save purification record
 */
export const recordPurification = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { portfolioId, year, charityName, receiptNumber, notes } = req.body;
    
    if (!portfolioId || !charityName || !receiptNumber) {
      return res.status(400).json({
        success: false,
        message: 'Portfolio ID, charity name, and receipt number are required'
      });
    }
    
    // Verify portfolio ownership
    const portfolioCheck = await pool.query(
      'SELECT id FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false',
      [portfolioId, userId]
    );
    
    if (portfolioCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }
    
    // Calculate purification amount
    const targetYear = year || new Date().getFullYear();
    const purification = await calculatePortfolioPurification(portfolioId, targetYear);
    
    // Save record
    const savedRecord = await savePurificationRecord(portfolioId, userId, {
      year: targetYear,
      totalPurification: purification.totalPurification,
      breakdown: purification.breakdown,
      charityName,
      receiptNumber,
      notes
    });
    
    res.status(201).json({
      success: true,
      data: {
        record: savedRecord,
        message: 'Purification recorded successfully'
      }
    });
  } catch (error) {
    logger.error('Record purification error:', error);
    res.status(500).json({
      success: false,
      message: 'Error recording purification'
    });
  }
};

/**
 * GET /api/purification/certificate/:id
 * Generate purification certificate
 */
export const getPurificationCertificate = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;
    
    // Verify ownership
    const checkResult = await pool.query(
      'SELECT user_id FROM purification_history WHERE id = $1',
      [id]
    );
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Purification record not found'
      });
    }
    
    if (checkResult.rows[0].user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    const certificate = await generatePurificationCertificate(id);
    
    res.setHeader('Content-Type', 'text/html');
    res.send(certificate);
  } catch (error) {
    logger.error('Get purification certificate error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating certificate'
    });
  }
};

/**
 * GET /api/purification/history
 * Get user's purification history
 */
export const getPurificationHistoryList = async (req, res) => {
  try {
    const userId = req.user.userId;
    const limit = parseInt(req.query.limit) || 10;
    
    const history = await getPurificationHistory(userId, limit);
    
    res.status(200).json({
      success: true,
      data: history
    });
  } catch (error) {
    logger.error('Get purification history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching purification history'
    });
  }
};

/**
 * GET /api/purification/due
 * Check if purification is due
 */
export const checkPurificationDueStatus = async (req, res) => {
  try {
    const userId = req.user.userId;
    
    const status = await checkPurificationDue(userId);
    
    res.status(200).json({
      success: true,
      data: status
    });
  } catch (error) {
    logger.error('Check purification due error:', error);
    res.status(500).json({
      success: false,
      message: 'Error checking purification status'
    });
  }
};

/**
 * GET /api/purification/charities
 * Get recommended charities
 */
export const getCharityList = async (req, res) => {
  try {
    const charities = await getCharityRecommendations();
    
    res.status(200).json({
      success: true,
      data: charities
    });
  } catch (error) {
    logger.error('Get charities error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching charities'
    });
  }
};