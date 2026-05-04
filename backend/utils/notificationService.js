import nodemailer from 'nodemailer';
import pool from '../config/database.js';
import { v4 as uuidv4 } from 'uuid';

// Email transporter configuration
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD
    }
  });
};

/**
 * Send Shariah alert email
 */
export const sendShariahAlertEmail = async (userId, holdingData) => {
  try {
    // Get user email and notification settings
    const userResult = await pool.query(`
      SELECT u.email, u.first_name, u.last_name, 
             uns.email_notifications, uns.shariah_alerts
      FROM users u
      LEFT JOIN user_notification_settings uns ON u.id = uns.user_id
      WHERE u.id = $1 AND u.is_active = true
    `, [userId]);

    if (userResult.rows.length === 0) {
      throw new Error('User not found');
    }

    const user = userResult.rows[0];
    
    // Check if user wants email notifications and shariah alerts
    if (!user.email_notifications || !user.shariah_alerts) {
      console.log(`User ${userId} has disabled shariah alerts or email notifications`);
      return false;
    }

    const transporter = createTransporter();
    
    const { symbol, oldStatus, newStatus, portfolioName, actionRequired } = holdingData;
    
    const emailSubject = `Shariah Alert: ${symbol} Status Changed`;
    
    const emailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Shariah Alert</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #2c3e50; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background-color: #f9f9f9; }
          .alert-box { 
            border-left: 4px solid #e74c3c; 
            background-color: #fff; 
            padding: 15px; 
            margin: 20px 0; 
            border-radius: 4px;
          }
          .status-change { 
            display: flex; 
            justify-content: space-between; 
            margin: 10px 0;
            padding: 10px;
            background-color: #f8f9fa;
            border-radius: 4px;
          }
          .old-status { color: #e74c3c; font-weight: bold; }
          .new-status { color: #27ae60; font-weight: bold; }
          .action-box { 
            background-color: #fff3cd; 
            border: 1px solid #ffeaa7; 
            padding: 15px; 
            border-radius: 4px;
            margin: 20px 0;
          }
          .footer { 
            margin-top: 30px; 
            padding-top: 20px; 
            border-top: 1px solid #eee; 
            text-align: center; 
            color: #7f8c8d; 
            font-size: 12px;
          }
          .unsubscribe-link { color: #3498db; text-decoration: none; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>HisaabAI Shariah Alert</h1>
          </div>
          
          <div class="content">
            <h2>Dear ${user.first_name} ${user.last_name},</h2>
            
            <p>We wanted to inform you about an important change in your portfolio:</p>
            
            <div class="alert-box">
              <h3>Stock Symbol: ${symbol}</h3>
              <p>Portfolio: ${portfolioName}</p>
              
              <div class="status-change">
                <div>
                  <span class="old-status">Old Status: ${oldStatus}</span>
                </div>
                <div>→</div>
                <div>
                  <span class="new-status">New Status: ${newStatus}</span>
                </div>
              </div>
            </div>
            
            ${actionRequired ? `
            <div class="action-box">
              <h4>Action Required:</h4>
              <p>${actionRequired}</p>
              <p>Please review this holding in your portfolio and consider taking appropriate action.</p>
            </div>
            ` : ''}
            
            <p>You can view your portfolio and make changes by logging into your HisaabAI account.</p>
            
            <p>Best regards,<br>
            The HisaabAI Team</p>
          </div>
          
          <div class="footer">
            <p>This is an automated notification from HisaabAI.</p>
            <p>If you no longer wish to receive these alerts, you can 
              <a href="${process.env.APP_URL || 'http://localhost:5173'}/unsubscribe/${user.unsubscribe_token}" 
                 class="unsubscribe-link">unsubscribe here</a>.</p>
            <p>© ${new Date().getFullYear()} HisaabAI. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const mailOptions = {
      from: `"HisaabAI Notifications" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
      to: user.email,
      subject: emailSubject,
      html: emailHtml,
      text: `Shariah Alert: ${symbol} status changed from ${oldStatus} to ${newStatus} in portfolio ${portfolioName}. Action required: ${actionRequired || 'Review holding.'}`
    };

    const info = await transporter.sendMail(mailOptions);
    
    // Log notification in database
    await pool.query(`
      INSERT INTO notifications (
        user_id, notification_type, title, message, metadata, is_sent, sent_via, sent_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `, [
      userId,
      'shariah_alert',
      emailSubject,
      `Shariah status changed for ${symbol}: ${oldStatus} → ${newStatus}`,
      JSON.stringify({
        symbol,
        oldStatus,
        newStatus,
        portfolioName,
        actionRequired,
        emailMessageId: info.messageId
      }),
      true,
      'email',
      new Date()
    ]);

    console.log(`✅ Shariah alert email sent to ${user.email}: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error('Error sending shariah alert email:', error);
    
    // Log failed notification
    try {
      await pool.query(`
        INSERT INTO notifications (
          user_id, notification_type, title, message, metadata, is_sent, sent_via
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [
        userId,
        'shariah_alert',
        'Shariah Alert Failed',
        `Failed to send shariah alert for ${holdingData?.symbol || 'unknown'}`,
        JSON.stringify({
          error: error.message,
          symbol: holdingData?.symbol,
          timestamp: new Date().toISOString()
        }),
        false,
        'email'
      ]);
    } catch (dbError) {
      console.error('Error logging failed notification:', dbError);
    }
    
    return false;
  }
};

/**
 * Send purification alert email
 */
export const sendPurificationAlertEmail = async (userId, purificationData) => {
  try {
    // Get user email and notification settings
    const userResult = await pool.query(`
      SELECT u.email, u.first_name, u.last_name, 
             uns.email_notifications, uns.purification_alerts
      FROM users u
      LEFT JOIN user_notification_settings uns ON u.id = uns.user_id
      WHERE u.id = $1 AND u.is_active = true
    `, [userId]);

    if (userResult.rows.length === 0) {
      throw new Error('User not found');
    }

    const user = userResult.rows[0];
    
    // Check if user wants email notifications and purification alerts
    if (!user.email_notifications || !user.purification_alerts) {
      console.log(`User ${userId} has disabled purification alerts or email notifications`);
      return false;
    }

    const transporter = createTransporter();
    
    const { symbol, purificationAmount, threshold, portfolioName, holdingName } = purificationData;
    
    const emailSubject = `Purification Alert: ${symbol} Exceeds Threshold`;
    
    const emailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Purification Alert</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #8e44ad; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background-color: #f9f9f9; }
          .alert-box { 
            border-left: 4px solid #e74c3c; 
            background-color: #fff; 
            padding: 15px; 
            margin: 20px 0; 
            border-radius: 4px;
          }
          .amount-box { 
            background-color: #fff3cd; 
            border: 1px solid #ffeaa7; 
            padding: 15px; 
            border-radius: 4px;
            margin: 20px 0;
            text-align: center;
          }
          .amount { 
            font-size: 24px; 
            font-weight: bold; 
            color: #e74c3c;
            margin: 10px 0;
          }
          .threshold { color: #7f8c8d; font-size: 14px; }
          .charity-list { 
            background-color: #d5f4e6; 
            border: 1px solid #a3e4d7; 
            padding: 15px; 
            border-radius: 4px;
            margin: 20px 0;
          }
          .footer { 
            margin-top: 30px; 
            padding-top: 20px; 
            border-top: 1px solid #eee; 
            text-align: center; 
            color: #7f8c8d; 
            font-size: 12px;
          }
          .unsubscribe-link { color: #3498db; text-decoration: none; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>HisaabAI Purification Alert</h1>
          </div>
          
          <div class="content">
            <h2>Dear ${user.first_name} ${user.last_name},</h2>
            
            <p>We wanted to inform you about purification requirements for your holdings:</p>
            
            <div class="alert-box">
              <h3>${holdingName || symbol}</h3>
              <p>Portfolio: ${portfolioName}</p>
              <p>Symbol: ${symbol}</p>
            </div>
            
            <div class="amount-box">
              <h4>Purification Amount Required:</h4>
              <div class="amount">Rs ${parseFloat(purificationAmount).toFixed(2)}</div>
              <p class="threshold">(Threshold: Rs ${parseFloat(threshold).toFixed(2)})</p>
            </div>
            
            <div class="charity-list">
              <h4>Suggested Charities:</h4>
              <ul>
                <li>Edhi Foundation</li>
                <li>Shaukat Khanum Memorial Cancer Hospital</li>
                <li>Al-Khidmat Foundation</li>
                <li>Saylani Welfare Trust</li>
                <li>JDC Foundation</li>
              </ul>
              <p>Please donate this amount to purify your earnings according to Islamic principles.</p>
            </div>
            
            <p>You can view purification details and track donations in your HisaabAI account.</p>
            
            <p>Best regards,<br>
            The HisaabAI Team</p>
          </div>
          
          <div class="footer">
            <p>This is an automated notification from HisaabAI.</p>
            <p>If you no longer wish to receive these alerts, you can 
              <a href="${process.env.APP_URL || 'http://localhost:5173'}/unsubscribe/${user.unsubscribe_token}" 
                 class="unsubscribe-link">unsubscribe here</a>.</p>
            <p>© ${new Date().getFullYear()} HisaabAI. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const mailOptions = {
      from: `"HisaabAI Notifications" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
      to: user.email,
      subject: emailSubject,
      html: emailHtml,
      text: `Purification Alert: ${symbol} requires purification of Rs ${purificationAmount} (threshold: Rs ${threshold}) in portfolio ${portfolioName}. Please donate to purify earnings.`
    };

    const info = await transporter.sendMail(mailOptions);
    
    // Log notification in database
    await pool.query(`
      INSERT INTO notifications (
        user_id, notification_type, title, message, metadata, is_sent, sent_via, sent_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `, [
      userId,
      'purification_alert',
      emailSubject,
      `Purification required for ${symbol}: Rs ${purificationAmount}`,
      JSON.stringify({
        symbol,
        purificationAmount,
        threshold,
        portfolioName,
        holdingName,
        emailMessageId: info.messageId
      }),
      true,
      'email',
      new Date()
    ]);

    console.log(`✅ Purification alert email sent to ${user.email}: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error('Error sending purification alert email:', error);
    
    // Log failed notification
    try {
      await pool.query(`
        INSERT INTO notifications (
          user_id, notification_type, title, message, metadata, is_sent, sent_via
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [
        userId,
        'purification_alert',
        'Purification Alert Failed',
        `Failed to send purification alert for ${purificationData?.symbol || 'unknown'}`,
        JSON.stringify({
          error: error.message,
          symbol: purificationData?.symbol,
          timestamp: new Date().toISOString()
        }),
        false,
        'email'
      ]);
    } catch (dbError) {
      console.error('Error logging failed notification:', dbError);
    }
    
    return false;
  }
};

/**
 * Initialize user notification settings
 */
export const initializeUserNotificationSettings = async (userId) => {
  try {
    // Check if settings already exist
    const existingResult = await pool.query(`
      SELECT id FROM user_notification_settings WHERE user_id = $1
    `, [userId]);

    if (existingResult.rows.length > 0) {
      return existingResult.rows[0];
    }

    // Create default settings
    const result = await pool.query(`
      INSERT INTO user_notification_settings (
        user_id, unsubscribe_token
      ) VALUES ($1, $2)
      RETURNING *
    `, [userId, uuidv4()]);

    return result.rows[0];
  } catch (error) {
    console.error('Error initializing user notification settings:', error);
    throw error;
  }
};

/**
 * Update user notification settings
 */
export const updateUserNotificationSettings = async (userId, settings) => {
  try {
    const result = await pool.query(`
      UPDATE user_notification_settings
      SET 
        email_notifications = COALESCE($2, email_notifications),
        push_notifications = COALESCE($3, push_notifications),
        sms_notifications = COALESCE($4, sms_notifications),
        shariah_alerts = COALESCE($5, shariah_alerts),
        purification_alerts = COALESCE($6, purification_alerts),
        portfolio_updates = COALESCE($7, portfolio_updates),
        market_alerts = COALESCE($8, market_alerts),
        daily_summary = COALESCE($9, daily_summary),
        weekly_report = COALESCE($10, weekly_report),
        updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $1
      RETURNING *
    `, [
      userId,
      settings.email_notifications,
      settings.push_notifications,
      settings.sms_notifications,
      settings.shariah_alerts,
      settings.purification_alerts,
      settings.portfolio_updates,
      settings.market_alerts,
      settings.daily_summary,
      settings.weekly_report
    ]);

    if (result.rows.length === 0) {
      // Create settings if they don't exist
      return await initializeUserNotificationSettings(userId);
    }

    return result.rows[0];
  } catch (error) {
    console.error('Error updating user notification settings:', error);
    throw error;
  }
};

/**
 * Get user notification settings
 */
export const getUserNotificationSettings = async (userId) => {
  try {
    const result = await pool.query(`
      SELECT * FROM user_notification_settings WHERE user_id = $1
    `, [userId]);

    if (result.rows.length === 0) {
      // Create default settings
      return await initializeUserNotificationSettings(userId);
    }

    return result.rows[0];
  } catch (error) {
    console.error('Error getting user notification settings:', error);
    throw error;
  }
};

/**
 * Unsubscribe user from notifications
 */
export const unsubscribeUser = async (unsubscribeToken) => {
  try {
    const result = await pool.query(`
      UPDATE user_notification_settings
      SET 
        email_notifications = false,
        push_notifications = false,
        sms_notifications = false,
        shariah_alerts = false,
        purification_alerts = false,
        portfolio_updates = false,
        market_alerts = false,
        daily_summary = false,
        weekly_report = false,
        updated_at = CURRENT_TIMESTAMP
      WHERE unsubscribe_token = $1
      RETURNING user_id
    `, [unsubscribeToken]);

    if (result.rows.length === 0) {
      throw new Error('Invalid unsubscribe token');
    }

    return result.rows[0].user_id;
  } catch (error) {
    console.error('Error unsubscribing user:', error);
    throw error;
  }
};

/**
 * Get user notifications
 */
export const getUserNotifications = async (userId, limit = 20, offset = 0) => {
  try {
    const notificationsResult = await pool.query(`
      SELECT * FROM notifications 
      WHERE user_id = $1 
      ORDER BY created_at DESC 
      LIMIT $2 OFFSET $3
    `, [userId, limit, offset]);

    const countResult = await pool.query(`
      SELECT COUNT(*) as total FROM notifications WHERE user_id = $1
    `, [userId]);

    const unreadCountResult = await pool.query(`
      SELECT COUNT(*) as unread FROM notifications 
      WHERE user_id = $1 AND is_read = false
    `, [userId]);

    return {
      notifications: notificationsResult.rows,
      total: parseInt(countResult.rows[0].total),
      unread: parseInt(unreadCountResult.rows[0].unread)
    };
  } catch (error) {
    console.error('Error getting user notifications:', error);
    throw error;
  }
};

/**
 * Mark notification as read
 */
export const markNotificationAsRead = async (notificationId, userId) => {
  try {
    const result = await pool.query(`
      UPDATE notifications 
      SET is_read = true, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1 AND user_id = $2
      RETURNING *
    `, [notificationId, userId]);

    return result.rows[0];
  } catch (error) {
    console.error('Error marking notification as read:', error);
    throw error;
  }
};

/**
 * Mark all notifications as read
 */
export const markAllNotificationsAsRead = async (userId) => {
  try {
    const result = await pool.query(`
      UPDATE notifications 
      SET is_read = true, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $1 AND is_read = false
      RETURNING COUNT(*) as updated_count
    `, [userId]);

    return parseInt(result.rows[0].updated_count);
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    throw error;
  }
};