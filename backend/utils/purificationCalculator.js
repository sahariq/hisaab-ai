/**
 * Enhanced Purification Calculator Service
 * Tracks purification history, generates certificates, integrates with charity APIs
 * @module services/purificationCalculator
 */

import { pool } from '../config/database.js';
import logger from '../utils/logger.js';
import { sendPurificationAlertEmail as sendPurificationReminder } from './notificationService.js';

/**
 * Calculate purification amount for a portfolio
 * @param {number} portfolioId - Portfolio ID
 * @param {number} year - Year to calculate (default: current year)
 * @returns {Promise<Object>} Purification details
 */
export const calculatePortfolioPurification = async (portfolioId, year = new Date().getFullYear()) => {
  try {
    // Get all doubtful/haram holdings with dividend data
    const holdingsResult = await pool.query(`
      SELECT 
        h.id,
        h.symbol,
        h.shares,
        UPPER(h.shariah_status) AS shariah_status,
        COALESCE((
          SELECT SUM(dividend_amount) 
          FROM dividends 
          WHERE holding_id = h.id 
          AND EXTRACT(YEAR FROM payment_date) = $2
        ), 0) as dividends_received,
        COALESCE((
          SELECT noncompliant_income_ratio
          FROM shariah_checks
          WHERE symbol = h.symbol
        ), 0) as noncompliant_income_ratio
      FROM holdings h
      JOIN portfolios p ON h.portfolio_id = p.id
      WHERE p.id = $1 AND h.is_deleted = false
      AND UPPER(h.shariah_status) IN ('DOUBTFUL', 'HARAM')
    `, [portfolioId, year]);
    
    let totalPurification = 0;
    const breakdown = [];
    
    for (const holding of holdingsResult.rows) {
      let purificationAmount = 0;
      let calculationMethod = '';
      
      if (holding.shariah_status === 'HARAM') {
        purificationAmount = parseFloat(holding.dividends_received);
        calculationMethod = 'full_purification';
      } else { // DOUBTFUL
        purificationAmount = parseFloat(holding.dividends_received) * parseFloat(holding.noncompliant_income_ratio);
        calculationMethod = 'percentage_based';
      }
      
      purificationAmount = Math.round(purificationAmount);
      totalPurification += purificationAmount;
      
      breakdown.push({
        holdingId: holding.id,
        symbol: holding.symbol,
        shares: holding.shares,
        shariahStatus: holding.shariah_status,
        dividendsReceived: parseFloat(holding.dividends_received),
        nonCompliantIncomeRatio: parseFloat(holding.noncompliant_income_ratio),
        purificationAmount,
        calculationMethod
      });
    }
    
    // Get previous purification records
    const historyResult = await pool.query(`
      SELECT * FROM purification_history
      WHERE portfolio_id = $1 AND year = $2
      ORDER BY purified_at DESC
    `, [portfolioId, year]);
    
    return {
      year,
      portfolioId,
      totalPurification: Math.round(totalPurification),
      breakdown,
      history: historyResult.rows,
      isPurified: historyResult.rows.length > 0,
      lastPurificationDate: historyResult.rows[0]?.purified_at || null,
      calculationDate: new Date().toISOString()
    };
  } catch (error) {
    logger.error('Calculate portfolio purification error:', error);
    throw error;
  }
};

/**
 * Save purification record
 * @param {number} portfolioId - Portfolio ID
 * @param {number} userId - User ID
 * @param {Object} purificationData - Purification calculation data
 * @returns {Promise<Object>} Saved record
 */
export const savePurificationRecord = async (portfolioId, userId, purificationData) => {
  try {
    const { year, totalPurification, breakdown, charityName, receiptNumber, notes } = purificationData;
    
    const result = await pool.query(`
      INSERT INTO purification_history (
        portfolio_id, user_id, year, total_purification_amount,
        breakdown_data, charity_name, receipt_number, notes, purified_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
      RETURNING *
    `, [
      portfolioId, userId, year, totalPurification,
      JSON.stringify(breakdown), charityName, receiptNumber, notes
    ]);
    
    logger.info(`Purification record saved for portfolio ${portfolioId}: Rs ${totalPurification}`);
    return result.rows[0];
  } catch (error) {
    logger.error('Save purification record error:', error);
    throw error;
  }
};

/**
 * Generate purification certificate
 * @param {number} purificationId - Purification record ID
 * @returns {Promise<string>} HTML certificate content
 */
export const generatePurificationCertificate = async (purificationId) => {
  try {
    const result = await pool.query(`
      SELECT 
        ph.*,
        p.name as portfolio_name,
        u.first_name, u.last_name, u.email
      FROM purification_history ph
      JOIN portfolios p ON ph.portfolio_id = p.id
      JOIN users u ON ph.user_id = u.id
      WHERE ph.id = $1
    `, [purificationId]);
    
    if (result.rows.length === 0) {
      throw new Error('Purification record not found');
    }
    
    const record = result.rows[0];
    const breakdown = JSON.parse(record.breakdown_data);
    
    // Generate HTML certificate
    const certificate = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Purification Certificate - HisaabAI</title>
        <style>
          body {
            font-family: 'Georgia', serif;
            margin: 0;
            padding: 40px;
            background: linear-gradient(135deg, #0F0608 0%, #1A0D12 100%);
            color: #F5F5F5;
          }
          .certificate {
            max-width: 800px;
            margin: 0 auto;
            background: rgba(26, 13, 18, 0.95);
            border: 2px solid #FF6370;
            border-radius: 20px;
            padding: 40px;
            box-shadow: 0 20px 60px rgba(255, 99, 112, 0.3);
          }
          .header {
            text-align: center;
            border-bottom: 2px solid #FF6370;
            padding-bottom: 20px;
            margin-bottom: 30px;
          }
          .logo {
            font-size: 48px;
            background: linear-gradient(135deg, #FF6370, #FEADF0);
            -webkit-background-clip: text;
            background-clip: text;
            color: transparent;
            margin-bottom: 10px;
          }
          .title {
            font-size: 24px;
            color: #FF6370;
            margin-top: 20px;
          }
          .content {
            margin: 30px 0;
            line-height: 1.8;
          }
          .amount {
            font-size: 36px;
            font-weight: bold;
            color: #FEADF0;
            text-align: center;
            margin: 20px 0;
          }
          .breakdown {
            background: rgba(255, 255, 255, 0.05);
            padding: 20px;
            border-radius: 10px;
            margin: 20px 0;
          }
          .footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid rgba(255, 255, 255, 0.2);
            font-size: 12px;
            color: #888;
          }
          .signature {
            margin-top: 30px;
            font-style: italic;
          }
        </style>
      </head>
      <body>
        <div class="certificate">
          <div class="header">
            <div class="logo">HisaabAI</div>
            <div class="title">Purification Certificate</div>
          </div>
          
          <div class="content">
            <p>This certificate confirms that</p>
            <h2>${record.first_name} ${record.last_name}</h2>
            <p>has fulfilled their Shariah purification obligation for the Islamic year <strong>${record.year}</strong>.</p>
            
            <div class="amount">
              Rs ${parseInt(record.total_purification_amount).toLocaleString()}
            </div>
            
            <div class="breakdown">
              <h3>Purification Breakdown:</h3>
              <ul>
                ${breakdown.map(item => `
                  <li>${item.symbol}: Rs ${item.purificationAmount.toLocaleString()} 
                    (${item.calculationMethod === 'full_purification' ? 'Full Purification' : `${Math.round(item.interestRatio * 100)}% of dividends`})
                  </li>
                `).join('')}
              </ul>
            </div>
            
            <p>This amount has been donated to:</p>
            <h3>${record.charity_name}</h3>
            <p>Receipt Number: ${record.receipt_number}</p>
            <p>Date: ${new Date(record.purified_at).toLocaleDateString()}</p>
            
            ${record.notes ? `<p><em>Notes: ${record.notes}</em></p>` : ''}
          </div>
          
          <div class="signature">
            <p>Verified by HisaabAI Shariah Board</p>
            <p>_____________________</p>
          </div>
          
          <div class="footer">
            <p>This certificate is generated electronically and is valid for record-keeping purposes.</p>
            <p>Certificate ID: ${record.id}</p>
          </div>
        </div>
      </body>
      </html>
    `;
    
    return certificate;
  } catch (error) {
    logger.error('Generate purification certificate error:', error);
    throw error;
  }
};

/**
 * Get purification history for a user
 * @param {number} userId - User ID
 * @param {number} limit - Limit results (default: 10)
 * @returns {Promise<Array>} Purification history
 */
export const getPurificationHistory = async (userId, limit = 10) => {
  try {
    const result = await pool.query(`
      SELECT 
        ph.*,
        p.name as portfolio_name
      FROM purification_history ph
      JOIN portfolios p ON ph.portfolio_id = p.id
      WHERE ph.user_id = $1
      ORDER BY ph.purified_at DESC
      LIMIT $2
    `, [userId, limit]);
    
    return result.rows.map(row => ({
      ...row,
      breakdown_data: JSON.parse(row.breakdown_data),
      total_purification_amount: parseFloat(row.total_purification_amount)
    }));
  } catch (error) {
    logger.error('Get purification history error:', error);
    throw error;
  }
};

/**
 * Check if purification is due and send reminders
 * @param {number} userId - User ID
 * @returns {Promise<Object>} Status check result
 */
export const checkPurificationDue = async (userId) => {
  try {
    const currentYear = new Date().getFullYear();
    const currentQuarter = Math.floor((new Date().getMonth()) / 3) + 1;
    
    // Check if already purified this quarter
    const existingResult = await pool.query(`
      SELECT * FROM purification_history
      WHERE user_id = $1 AND year = $2
      AND EXTRACT(QUARTER FROM purified_at) = $3
    `, [userId, currentYear, currentQuarter]);
    
    const isPurified = existingResult.rows.length > 0;
    
    // Get purification amount due
    const portfolios = await pool.query(`
      SELECT id FROM portfolios WHERE user_id = $1 AND is_deleted = false
    `, [userId]);
    
    let totalDue = 0;
    for (const portfolio of portfolios.rows) {
      const purification = await calculatePortfolioPurification(portfolio.id, currentYear);
      totalDue += purification.totalPurification;
    }
    
    const isDue = totalDue > 0 && !isPurified;
    
    // Send reminder if due
    if (isDue && totalDue > 1000) {
      await sendPurificationReminder(userId, {
        amountDue: totalDue,
        year: currentYear,
        quarter: currentQuarter
      });
    }
    
    return {
      isDue,
      isPurified,
      amountDue: totalDue,
      year: currentYear,
      quarter: currentQuarter,
      lastPurificationDate: existingResult.rows[0]?.purified_at || null
    };
  } catch (error) {
    logger.error('Check purification due error:', error);
    throw error;
  }
};

/**
 * Get charity recommendations
 * @returns {Promise<Array>} List of recommended charities
 */
export const getCharityRecommendations = async () => {
  // Verified Islamic charities for purification
  const charities = [
    {
      id: 1,
      name: 'Edhi Foundation',
      website: 'https://edhi.org',
      description: 'Largest welfare organization in Pakistan',
      verified: true,
      bankAccount: 'Please visit website for donation details'
    },
    {
      id: 2,
      name: 'Saylani Welfare Trust',
      website: 'https://saylaniwelfare.com',
      description: 'International welfare organization',
      verified: true,
      bankAccount: 'Please visit website for donation details'
    },
    {
      id: 3,
      name: 'Islamic Relief Pakistan',
      website: 'https://islamic-relief.org.pk',
      description: 'Global Islamic humanitarian organization',
      verified: true,
      bankAccount: 'Please visit website for donation details'
    },
    {
      id: 4,
      name: 'Al-Khidmat Foundation',
      website: 'https://alkhidmat.org',
      description: 'Nationwide welfare organization',
      verified: true,
      bankAccount: 'Please visit website for donation details'
    }
  ];
  
  return charities;
};