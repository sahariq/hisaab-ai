/**
 * Notification WebSocket event handlers
 * @module socket/notificationHandler
 */

import { pool } from '../config/database.js';
import logger from '../utils/logger.js';

/**
 * Send real-time notification to user
 * @param {Object} io - Socket.IO instance
 * @param {number} userId - User ID
 * @param {Object} notification - Notification object
 */
export const sendRealTimeNotification = async (io, userId, notification) => {
  try {
    // Store in database
    const result = await pool.query(`
      INSERT INTO notifications (user_id, type, title, message, data, priority, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, NOW())
      RETURNING id
    `, [userId, notification.type, notification.title, notification.message, JSON.stringify(notification.data || {}), notification.priority || 'normal']);
    
    const notificationId = result.rows[0].id;
    
    // Emit to user's room
    io.to(`user:${userId}`).emit('notification:new', {
      id: notificationId,
      ...notification,
      timestamp: new Date().toISOString()
    });
    
    // Update unread count for user
    const countResult = await pool.query(`
      SELECT COUNT(*) FROM notifications 
      WHERE user_id = $1 AND read_at IS NULL
    `, [userId]);
    
    io.to(`user:${userId}`).emit('notifications:count', {
      count: parseInt(countResult.rows[0].count)
    });
    
    logger.info(`Notification sent to user ${userId}: ${notification.title}`);
  } catch (error) {
    logger.error('Send real-time notification error:', error);
  }
};

/**
 * Broadcast system notification to all connected users
 * @param {Object} io - Socket.IO instance
 * @param {Object} notification - Notification object
 */
export const broadcastSystemNotification = (io, notification) => {
  io.emit('system:notification', {
    ...notification,
    timestamp: new Date().toISOString()
  });
};

/**
 * Get unread notifications for user
 * @param {number} userId - User ID
 * @returns {Promise<Array>} Unread notifications
 */
export const getUnreadNotifications = async (userId) => {
  try {
    const result = await pool.query(`
      SELECT id, type, title, message, data, priority, created_at
      FROM notifications
      WHERE user_id = $1 AND read_at IS NULL
      ORDER BY created_at DESC
      LIMIT 50
    `, [userId]);
    
    return result.rows;
  } catch (error) {
    logger.error('Get unread notifications error:', error);
    return [];
  }
};

/**
 * Mark all notifications as read for user
 * @param {number} userId - User ID
 * @returns {Promise<boolean>} Success status
 */
export const markAllNotificationsRead = async (userId) => {
  try {
    await pool.query(`
      UPDATE notifications 
      SET read_at = NOW() 
      WHERE user_id = $1 AND read_at IS NULL
    `, [userId]);
    
    return true;
  } catch (error) {
    logger.error('Mark all notifications read error:', error);
    return false;
  }
};