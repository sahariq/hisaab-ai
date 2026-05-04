/**
 * Purification Reminder Background Job
 * Sends quarterly reminders for pending purification
 * @module jobs/purificationReminderJob
 */

import cron from 'node-cron';
import { pool } from '../config/database.js';
import { checkPurificationDue } from '../services/purificationCalculator.js';
import { sendPurificationReminder } from '../services/notificationService.js';
import logger from '../utils/logger.js';

/**
 * Check all users for pending purification
 */
const checkAllUsersPurification = async () => {
  const startTime = Date.now();
  logger.info('Starting purification reminder job...');
  
  try {
    // Get all active users
    const usersResult = await pool.query(`
      SELECT id, email, first_name, last_name
      FROM users
      WHERE is_active = true
    `);
    
    let remindersSent = 0;
    let purificationDue = 0;
    
    for (const user of usersResult.rows) {
      try {
        const status = await checkPurificationDue(user.id);
        
        if (status.isDue && status.amountDue > 0) {
          purificationDue++;
          
          // Send reminder if amount is significant (> Rs 500)
          if (status.amountDue > 500) {
            await sendPurificationReminder(user.id, {
              amountDue: status.amountDue,
              year: status.year,
              quarter: status.quarter,
              userEmail: user.email,
              userName: `${user.first_name} ${user.last_name}`
            });
            remindersSent++;
            logger.info(`Reminder sent to ${user.email} - Amount due: Rs ${status.amountDue}`);
          }
        }
      } catch (err) {
        logger.error(`Failed to check purification for user ${user.id}:`, err);
      }
    }
    
    const duration = Date.now() - startTime;
    logger.info(`Purification reminder job completed in ${duration}ms. Sent ${remindersSent} reminders to ${purificationDue} users with due purification.`);
    
    // Log job execution
    await logJobExecution('purificationReminder', 'success', duration, {
      usersChecked: usersResult.rows.length,
      purificationDue,
      remindersSent
    });
  } catch (error) {
    logger.error('Purification reminder job failed:', error);
    await logJobExecution('purificationReminder', 'failed', Date.now() - startTime, { error: error.message });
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
 * Initialize purification reminder cron job (runs daily at 9 AM)
 */
export const initPurificationReminderJob = () => {
  // Schedule job to run daily at 9 AM
  cron.schedule('0 9 * * *', async () => {
    // Check if it's the first week of the quarter
    const currentMonth = new Date().getMonth();
    const isFirstWeekOfQuarter = [0, 3, 6, 9].includes(currentMonth);
    
    if (isFirstWeekOfQuarter) {
      await checkAllUsersPurification();
    }
  });
  
  logger.info('Purification reminder job scheduled: daily at 9 AM (runs fully only on first week of quarter)');
};

export default { initPurificationReminderJob };