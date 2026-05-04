import express from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  sendShariahAlert,
  sendPurificationAlert,
  getNotificationSettings,
  updateNotificationSettings,
  getNotifications,
  markAsRead,
  markAllAsRead,
  unsubscribe,
  testEmailConfiguration
} from '../controllers/notificationController.js';
import {
  validateShariahAlert,
  validatePurificationAlert,
  validateNotificationSettings,
  validateGetNotifications,
  validateMarkAsRead,
  validateUnsubscribe
} from '../validators/notificationValidator.js';

const router = express.Router();

// All notification routes except unsubscribe require authentication
router.use(authenticate);

/**
 * @route   POST /api/notifications/shariah-alert
 * @desc    Send shariah alert email when status changes
 * @access  Private
 */
router.post('/shariah-alert', validateShariahAlert, sendShariahAlert);

/**
 * @route   POST /api/notifications/purification-alert
 * @desc    Send purification alert email when amount exceeds threshold
 * @access  Private
 */
router.post('/purification-alert', validatePurificationAlert, sendPurificationAlert);

/**
 * @route   GET /api/notifications/settings
 * @desc    Get user notification settings
 * @access  Private
 */
router.get('/settings', getNotificationSettings);

/**
 * @route   PUT /api/notifications/settings
 * @desc    Update user notification settings
 * @access  Private
 */
router.put('/settings', validateNotificationSettings, updateNotificationSettings);

/**
 * @route   GET /api/notifications
 * @desc    Get user notifications
 * @access  Private
 */
router.get('/', validateGetNotifications, getNotifications);

/**
 * @route   PUT /api/notifications/:id/read
 * @desc    Mark notification as read
 * @access  Private
 */
router.put('/:id/read', validateMarkAsRead, markAsRead);

/**
 * @route   PUT /api/notifications/read-all
 * @desc    Mark all notifications as read
 * @access  Private
 */
router.put('/read-all', markAllAsRead);

/**
 * @route   POST /api/notifications/test-email
 * @desc    Test email configuration
 * @access  Private
 */
router.post('/test-email', testEmailConfiguration);

/**
 * @route   GET /api/notifications/unsubscribe/:token
 * @desc    Unsubscribe user from notifications (public route)
 * @access  Public
 */
router.get('/unsubscribe/:token', validateUnsubscribe, unsubscribe);

export default router;