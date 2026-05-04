/**
 * Compliance Check Background Job - Re-checks Shariah status weekly
 * @module jobs/complianceCheckJob
 */

import cron from 'node-cron';
import { pool } from '../config/database.js';
import { checkShariahCompliance } from '../services/shariahService.js';
import logger from '../utils/logger.js';
import { emitShariahAlert } from '../socket/socketManager.js';
import { sendShariahStatusChangeAlert } from '../services/notificationService.js';

/**
 * Re-check Shariah compliance for all holdings
 */
const runComplianceCheck = async () => {
  const startTime = Date.now();
  logger.info('Starting Shariah compliance check job...');
  
  try {
    // Get all holdings that need checking (older than 7 days or never checked)
    const { rows: holdings } = await pool.query(`
      SELECT 
        h.id as holding_id,
        h.symbol,
        h.portfolio_id,
        h.shariah_status as current_status,
        p.user_id
      FROM holdings h
      JOIN portfolios p ON h.portfolio_id = p.id
      WHERE h.is_deleted = false
        AND (
          h.shariah_checked_at IS NULL 
          OR h.shariah_checked_at < NOW() - INTERVAL '7 days'
        )
      LIMIT 100
    `);
    
    logger.info(`Found ${holdings.length} holdings to check`);
    
    let statusChanges = 0;
    
    for (const holding of holdings) {
      try {
        // Perform compliance check
        const complianceResult = await checkShariahCompliance(holding.symbol);
        const newStatus = complianceResult.overallStatus;
        
        // Update database
        await pool.query(`
          UPDATE holdings 
          SET shariah_status = $1, 
              shariah_checked_at = NOW(),
              compliance_score = $2,
              last_shariah_check = $3
          WHERE id = $4
        `, [
          newStatus,
          complianceResult.complianceScore || 100,
          new Date().toISOString(),
          holding.holding_id
        ]);
        
        // Check if status changed
        if (holding.current_status !== newStatus) {
          statusChanges++;
          logger.info(`Status changed for ${holding.symbol}: ${holding.current_status} -> ${newStatus}`);
          
          // Send real-time alert
          emitShariahAlert(holding.user_id, {
            symbol: holding.symbol,
            oldStatus: holding.current_status,
            newStatus: newStatus,
            message: `Shariah status for ${holding.symbol} changed from ${holding.current_status} to ${newStatus}`
          });
          
          // Send email notification
          await sendShariahStatusChangeAlert(holding.user_id, {
            symbol: holding.symbol,
            oldStatus: holding.current_status,
            newStatus: newStatus,
            reason: complianceResult.reason
          });
        }
      } catch (err) {
        logger.error(`Failed to check compliance for ${holding.symbol}:`, err);
      }
    }
    
    const duration = Date.now() - startTime;
    logger.info(`Compliance check completed in ${duration}ms. ${statusChanges} status changes detected.`);
    
    // Log job execution
    await logJobExecution('complianceCheck', 'success', duration, {
      holdingsChecked: holdings.length,
      statusChanges
    });
  } catch (error) {
    logger.error('Compliance check job failed:', error);
    await logJobExecution('complianceCheck', 'failed', Date.now() - startTime, { error: error.message });
  }
};

/**
 * Log job execution to database
 */
const logJobExecution = async (jobName, status, duration, metadata = {}) => {
  try {
    await pool.query(`
      INSERT INTO job_history (job_name, status, duration_ms, metadata, executed_at)
      VALUES ($1, $2, $3, $4, NOW())
    `, [jobName, status, duration, JSON.stringify(metadata)]);
  } catch (err) {
    logger.error('Failed to log job execution:', err);
  }
};

/**
 * Initialize compliance check cron job (runs weekly on Sunday at 2 AM)
 */
export const initComplianceCheckJob = () => {
  // Schedule job to run at 2 AM every Sunday
  cron.schedule('0 2 * * 0', async () => {
    await runComplianceCheck();
  });
  
  logger.info('Compliance check job scheduled: Sundays at 2 AM');
  
  // Optional: Run on startup for initial check
  // setTimeout(async () => {
  //   await runComplianceCheck();
  // }, 10000);
};

export default { initComplianceCheckJob };