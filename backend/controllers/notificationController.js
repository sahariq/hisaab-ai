import {
  sendShariahAlertEmail,
  sendPurificationAlertEmail,
  initializeUserNotificationSettings,
  updateUserNotificationSettings,
  getUserNotificationSettings,
  unsubscribeUser,
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead
} from '../utils/notificationService.js';
import pool from '../config/database.js';

/**
 * POST /api/notifications/shariah-alert
 * Send shariah alert email when status changes
 */
export const sendShariahAlert = async (req, res) => {
  try {
    const { symbol, oldStatus, newStatus, portfolioId, actionRequired } = req.body;
    const userId = req.user.id;

    // Validate required fields
    if (!symbol || !oldStatus || !newStatus || !portfolioId) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: symbol, oldStatus, newStatus, portfolioId'
      });
    }

    // Get portfolio details
    const portfolioResult = await pool.query(`
      SELECT name FROM portfolios 
      WHERE id = $1 AND user_id = $2 AND is_deleted = false
    `, [portfolioId, userId]);

    if (portfolioResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    const portfolioName = portfolioResult.rows[0].name;

    // Send shariah alert email
    const emailSent = await sendShariahAlertEmail(userId, {
      symbol,
      oldStatus,
      newStatus,
      portfolioName,
      actionRequired: actionRequired || `Stock ${symbol} status changed from ${oldStatus} to ${newStatus}. Please review your holding.`
    });

    if (emailSent) {
      res.status(200).json({
        success: true,
        message: 'Shariah alert email sent successfully',
        data: {
          symbol,
          oldStatus,
          newStatus,
          portfolioName,
          emailSent: true
        }
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send shariah alert email',
        data: {
          symbol,
          oldStatus,
          newStatus,
          portfolioName,
          emailSent: false
        }
      });
    }
  } catch (error) {
    console.error('Send shariah alert error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending shariah alert',
      error: error.message
    });
  }
};

/**
 * POST /api/notifications/purification-alert
 * Send purification alert email when amount exceeds threshold
 */
export const sendPurificationAlert = async (req, res) => {
  try {
    const { symbol, purificationAmount, portfolioId, holdingName } = req.body;
    const userId = req.user.id;
    const threshold = req.body.threshold || 1000; // Default threshold: Rs 1000

    // Validate required fields
    if (!symbol || !purificationAmount || !portfolioId) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: symbol, purificationAmount, portfolioId'
      });
    }

    // Check if purification amount exceeds threshold
    if (parseFloat(purificationAmount) <= parseFloat(threshold)) {
      return res.status(200).json({
        success: true,
        message: 'Purification amount does not exceed threshold',
        data: {
          symbol,
          purificationAmount,
          threshold,
          exceedsThreshold: false
        }
      });
    }

    // Get portfolio details
    const portfolioResult = await pool.query(`
      SELECT name FROM portfolios 
      WHERE id = $1 AND user_id = $2 AND is_deleted = false
    `, [portfolioId, userId]);

    if (portfolioResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    const portfolioName = portfolioResult.rows[0].name;

    // Send purification alert email
    const emailSent = await sendPurificationAlertEmail(userId, {
      symbol,
      purificationAmount,
      threshold,
      portfolioName,
      holdingName: holdingName || symbol
    });

    if (emailSent) {
      res.status(200).json({
        success: true,
        message: 'Purification alert email sent successfully',
        data: {
          symbol,
          purificationAmount,
          threshold,
          portfolioName,
          exceedsThreshold: true,
          emailSent: true
        }
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send purification alert email',
        data: {
          symbol,
          purificationAmount,
          threshold,
          portfolioName,
          exceedsThreshold: true,
          emailSent: false
        }
      });
    }
  } catch (error) {
    console.error('Send purification alert error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending purification alert',
      error: error.message
    });
  }
};

/**
 * GET /api/notifications/settings
 * Get user notification settings
 */
export const getNotificationSettings = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const settings = await getUserNotificationSettings(userId);
    
    res.status(200).json({
      success: true,
      data: settings
    });
  } catch (error) {
    console.error('Get notification settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting notification settings',
      error: error.message
    });
  }
};

/**
 * PUT /api/notifications/settings
 * Update user notification settings
 */
export const updateNotificationSettings = async (req, res) => {
  try {
    const userId = req.user.id;
    const settings = req.body;
    
    const updatedSettings = await updateUserNotificationSettings(userId, settings);
    
    res.status(200).json({
      success: true,
      message: 'Notification settings updated successfully',
      data: updatedSettings
    });
  } catch (error) {
    console.error('Update notification settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating notification settings',
      error: error.message
    });
  }
};

/**
 * GET /api/notifications
 * Get user notifications
 */
export const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 20, offset = 0 } = req.query;
    
    const notifications = await getUserNotifications(userId, parseInt(limit), parseInt(offset));
    
    res.status(200).json({
      success: true,
      data: notifications
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting notifications',
      error: error.message
    });
  }
};

/**
 * PUT /api/notifications/:id/read
 * Mark notification as read
 */
export const markAsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    
    const notification = await markNotificationAsRead(id, userId);
    
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      data: notification
    });
  } catch (error) {
    console.error('Mark notification as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Error marking notification as read',
      error: error.message
    });
  }
};

/**
 * PUT /api/notifications/read-all
 * Mark all notifications as read
 */
export const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const updatedCount = await markAllNotificationsAsRead(userId);
    
    res.status(200).json({
      success: true,
      message: `Marked ${updatedCount} notifications as read`,
      data: { updatedCount }
    });
  } catch (error) {
    console.error('Mark all notifications as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Error marking all notifications as read',
      error: error.message
    });
  }
};

/**
 * GET /api/notifications/unsubscribe/:token
 * Unsubscribe user from notifications
 */
export const unsubscribe = async (req, res) => {
  try {
    const { token } = req.params;
    
    const userId = await unsubscribeUser(token);
    
    res.status(200).json({
      success: true,
      message: 'Successfully unsubscribed from all notifications',
      data: { userId }
    });
  } catch (error) {
    console.error('Unsubscribe error:', error);
    res.status(400).json({
      success: false,
      message: 'Invalid unsubscribe token',
      error: error.message
    });
  }
};

/**
 * POST /api/notifications/test-email
 * Test email configuration (admin only)
 */
export const testEmailConfiguration = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Check if user is admin (in a real app, you'd have admin role check)
    // For now, allow any authenticated user to test
    
    // Get user email
    const userResult = await pool.query(`
      SELECT email, first_name, last_name FROM users WHERE id = $1
    `, [userId]);

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const user = userResult.rows[0];
    
    // Send test email
    const nodemailer = await import('nodemailer');
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD
      }
    });

    const mailOptions = {
      from: `"HisaabAI Test" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
      to: user.email,
      subject: 'HisaabAI Email Configuration Test',
      html: `
        <h1>Email Configuration Test</h1>
        <p>Hello ${user.first_name} ${user.last_name},</p>
        <p>This is a test email to verify that your HisaabAI email configuration is working correctly.</p>
        <p>If you received this email, your SMTP settings are properly configured.</p>
        <p>Best regards,<br>The HisaabAI Team</p>
      `,
      text: `Test email from HisaabAI. If you received this, your email configuration is working.`
    };

    const info = await transporter.sendMail(mailOptions);
    
    res.status(200).json({
      success: true,
      message: 'Test email sent successfully',
      data: {
        email: user.email,
        messageId: info.messageId,
        response: info.response
      }
    });
  } catch (error) {
    console.error('Test email configuration error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending test email',
      error: error.message
    });
  }
};