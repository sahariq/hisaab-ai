import cron from 'node-cron';
import pool from '../config/database.js';
import { sendPurificationAlertEmail } from '../utils/notificationService.js';

/**
 * Check for purification threshold violations and send alerts
 */
export const checkPurificationAlerts = async () => {
  try {
    console.log('🔍 Checking for purification threshold violations...');
    
    // Get all purification records that exceed threshold (Rs 1000)
    const purificationResult = await pool.query(`
      SELECT 
        pr.id,
        pr.portfolio_id,
        pr.symbol,
        pr.impure_income,
        pr.purification_amount,
        pr.reason,
        p.user_id,
        p.name as portfolio_name,
        u.email,
        u.first_name,
        u.last_name,
        uns.purification_alerts,
        uns.email_notifications
      FROM purification_records pr
      JOIN portfolios p ON pr.portfolio_id = p.id AND p.is_deleted = false
      JOIN users u ON p.user_id = u.id AND u.is_active = true
      LEFT JOIN user_notification_settings uns ON u.id = uns.user_id
      WHERE pr.purification_amount >= 1000
        AND pr.status = 'Pending'
        AND (uns.purification_alerts IS NULL OR uns.purification_alerts = true)
        AND (uns.email_notifications IS NULL OR uns.email_notifications = true)
      ORDER BY pr.purification_amount DESC
    `);

    const records = purificationResult.rows;
    console.log(`Found ${records.length} purification records exceeding threshold`);

    let alertsSent = 0;
    let alertsFailed = 0;

    // Send alerts for each record
    for (const record of records) {
      try {
        const emailSent = await sendPurificationAlertEmail(record.user_id, {
          symbol: record.symbol,
          purificationAmount: record.purification_amount,
          threshold: 1000,
          portfolioName: record.portfolio_name,
          holdingName: record.symbol
        });

        if (emailSent) {
          alertsSent++;
          
          // Mark as alerted (optional - you could add a field to track this)
          await pool.query(`
            UPDATE purification_records 
            SET status = 'Completed', updated_at = CURRENT_TIMESTAMP
            WHERE id = $1
          `, [record.id]);
        } else {
          alertsFailed++;
        }
      } catch (error) {
        console.error(`Error sending alert for record ${record.id}:`, error);
        alertsFailed++;
      }
    }

    console.log(`✅ Purification alerts: ${alertsSent} sent, ${alertsFailed} failed`);
    return { alertsSent, alertsFailed };
  } catch (error) {
    console.error('Error checking purification alerts:', error);
    return { alertsSent: 0, alertsFailed: 0, error: error.message };
  }
};

/**
 * Check for shariah status changes and send alerts
 */
export const checkShariahStatusAlerts = async () => {
  try {
    console.log('🔍 Checking for shariah status changes...');
    
    // Get holdings where shariah status has changed recently (last 24 hours)
    const holdingsResult = await pool.query(`
      SELECT 
        h.id,
        h.portfolio_id,
        h.symbol,
        h.company_name,
        h.shariah_status as current_status,
        sc.status as new_status,
        p.user_id,
        p.name as portfolio_name,
        u.email,
        u.first_name,
        u.last_name,
        uns.shariah_alerts,
        uns.email_notifications
      FROM holdings h
      JOIN portfolios p ON h.portfolio_id = p.id AND p.is_deleted = false
      JOIN users u ON p.user_id = u.id AND u.is_active = true
      JOIN shariah_checks sc ON h.symbol = sc.symbol
      LEFT JOIN user_notification_settings uns ON u.id = uns.user_id
      WHERE h.shariah_status != sc.status
        AND sc.last_checked >= NOW() - INTERVAL '24 hours'
        AND h.is_deleted = false
        AND (uns.shariah_alerts IS NULL OR uns.shariah_alerts = true)
        AND (uns.email_notifications IS NULL OR uns.email_notifications = true)
      ORDER BY h.current_value DESC
    `);

    const holdings = holdingsResult.rows;
    console.log(`Found ${holdings.length} holdings with shariah status changes`);

    let alertsSent = 0;
    let alertsFailed = 0;

    // Send alerts for each holding
    for (const holding of holdings) {
      try {
        const { sendShariahAlertEmail } = await import('../utils/notificationService.js');
        
        const emailSent = await sendShariahAlertEmail(holding.user_id, {
          symbol: holding.symbol,
          oldStatus: holding.current_status,
          newStatus: holding.new_status,
          portfolioName: holding.portfolio_name,
          actionRequired: `Stock ${holding.symbol} status changed from ${holding.current_status} to ${holding.new_status}. Please review your holding.`
        });

        if (emailSent) {
          alertsSent++;
          
          // Update holding status to match shariah check
          await pool.query(`
            UPDATE holdings 
            SET shariah_status = $1, updated_at = CURRENT_TIMESTAMP
            WHERE id = $2
          `, [holding.new_status, holding.id]);
        } else {
          alertsFailed++;
        }
      } catch (error) {
        console.error(`Error sending shariah alert for holding ${holding.id}:`, error);
        alertsFailed++;
      }
    }

    console.log(`✅ Shariah alerts: ${alertsSent} sent, ${alertsFailed} failed`);
    return { alertsSent, alertsFailed };
  } catch (error) {
    console.error('Error checking shariah status alerts:', error);
    return { alertsSent: 0, alertsFailed: 0, error: error.message };
  }
};

/**
 * Initialize purification alert job (runs daily at 9 AM)
 */
export const initializePurificationAlertJob = () => {
  // Schedule job to run daily at 9 AM
  const job = cron.schedule('0 9 * * *', async () => {
    console.log('⏰ Running daily purification alert check...');
    await checkPurificationAlerts();
    await checkShariahStatusAlerts();
  }, {
    scheduled: true,
    timezone: 'Asia/Karachi'
  });

  console.log('✅ Purification alert job scheduled (daily at 9 AM)');
  return job;
};

/**
 * Run immediate check (for testing or manual trigger)
 */
export const runImmediateCheck = async () => {
  console.log('🚀 Running immediate purification and shariah alert check...');
  const purificationResult = await checkPurificationAlerts();
  const shariahResult = await checkShariahStatusAlerts();
  
  return {
    purification: purificationResult,
    shariah: shariahResult,
    totalAlertsSent: purificationResult.alertsSent + shariahResult.alertsSent,
    totalAlertsFailed: purificationResult.alertsFailed + shariahResult.alertsFailed
  };
};