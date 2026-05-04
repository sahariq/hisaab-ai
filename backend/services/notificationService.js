// Re-exports from utils/notificationService with aliases that jobs/controllers expect
export {
  sendShariahAlertEmail,
  sendShariahAlertEmail as sendShariahStatusChangeAlert,
  sendPurificationAlertEmail,
  sendPurificationAlertEmail as sendPurificationReminder,
  initializeUserNotificationSettings,
  updateUserNotificationSettings,
  getUserNotificationSettings,
  unsubscribeUser,
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from '../utils/notificationService.js';
