import Joi from 'joi';

// Shariah alert validation schema
export const shariahAlertSchema = Joi.object({
  symbol: Joi.string().required().max(10).messages({
    'string.empty': 'Stock symbol is required',
    'string.max': 'Stock symbol cannot exceed 10 characters'
  }),
  oldStatus: Joi.string().required().valid('Halal', 'Doubtful', 'Haram').messages({
    'string.empty': 'Old status is required',
    'any.only': 'Old status must be one of: Halal, Doubtful, Haram'
  }),
  newStatus: Joi.string().required().valid('Halal', 'Doubtful', 'Haram').messages({
    'string.empty': 'New status is required',
    'any.only': 'New status must be one of: Halal, Doubtful, Haram'
  }),
  portfolioId: Joi.number().integer().positive().required().messages({
    'number.base': 'Portfolio ID must be a number',
    'number.integer': 'Portfolio ID must be an integer',
    'number.positive': 'Portfolio ID must be positive',
    'any.required': 'Portfolio ID is required'
  }),
  actionRequired: Joi.string().optional().max(500).messages({
    'string.max': 'Action required cannot exceed 500 characters'
  })
});

// Purification alert validation schema
export const purificationAlertSchema = Joi.object({
  symbol: Joi.string().required().max(10).messages({
    'string.empty': 'Stock symbol is required',
    'string.max': 'Stock symbol cannot exceed 10 characters'
  }),
  purificationAmount: Joi.number().positive().required().messages({
    'number.base': 'Purification amount must be a number',
    'number.positive': 'Purification amount must be positive',
    'any.required': 'Purification amount is required'
  }),
  portfolioId: Joi.number().integer().positive().required().messages({
    'number.base': 'Portfolio ID must be a number',
    'number.integer': 'Portfolio ID must be an integer',
    'number.positive': 'Portfolio ID must be positive',
    'any.required': 'Portfolio ID is required'
  }),
  threshold: Joi.number().positive().optional().default(1000).messages({
    'number.base': 'Threshold must be a number',
    'number.positive': 'Threshold must be positive'
  }),
  holdingName: Joi.string().optional().max(255).messages({
    'string.max': 'Holding name cannot exceed 255 characters'
  })
});

// Notification settings validation schema
export const notificationSettingsSchema = Joi.object({
  email_notifications: Joi.boolean().optional().messages({
    'boolean.base': 'Email notifications must be true or false'
  }),
  push_notifications: Joi.boolean().optional().messages({
    'boolean.base': 'Push notifications must be true or false'
  }),
  sms_notifications: Joi.boolean().optional().messages({
    'boolean.base': 'SMS notifications must be true or false'
  }),
  shariah_alerts: Joi.boolean().optional().messages({
    'boolean.base': 'Shariah alerts must be true or false'
  }),
  purification_alerts: Joi.boolean().optional().messages({
    'boolean.base': 'Purification alerts must be true or false'
  }),
  portfolio_updates: Joi.boolean().optional().messages({
    'boolean.base': 'Portfolio updates must be true or false'
  }),
  market_alerts: Joi.boolean().optional().messages({
    'boolean.base': 'Market alerts must be true or false'
  }),
  daily_summary: Joi.boolean().optional().messages({
    'boolean.base': 'Daily summary must be true or false'
  }),
  weekly_report: Joi.boolean().optional().messages({
    'boolean.base': 'Weekly report must be true or false'
  })
});

// Get notifications query validation schema
export const getNotificationsSchema = Joi.object({
  limit: Joi.number().integer().positive().max(100).optional().default(20).messages({
    'number.base': 'Limit must be a number',
    'number.integer': 'Limit must be an integer',
    'number.positive': 'Limit must be positive',
    'number.max': 'Limit cannot exceed 100'
  }),
  offset: Joi.number().integer().min(0).optional().default(0).messages({
    'number.base': 'Offset must be a number',
    'number.integer': 'Offset must be an integer',
    'number.min': 'Offset cannot be negative'
  })
});

// Mark notification as read validation schema
export const markAsReadSchema = Joi.object({
  id: Joi.string().required().messages({
    'string.empty': 'Notification ID is required'
  })
});

// Unsubscribe validation schema
export const unsubscribeSchema = Joi.object({
  token: Joi.string().required().messages({
    'string.empty': 'Unsubscribe token is required'
  })
});

// Validation middleware
export const validateShariahAlert = (req, res, next) => {
  const { error } = shariahAlertSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      error: error.details[0].message
    });
  }
  next();
};

export const validatePurificationAlert = (req, res, next) => {
  const { error } = purificationAlertSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      error: error.details[0].message
    });
  }
  next();
};

export const validateNotificationSettings = (req, res, next) => {
  const { error } = notificationSettingsSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      error: error.details[0].message
    });
  }
  next();
};

export const validateGetNotifications = (req, res, next) => {
  const { error } = getNotificationsSchema.validate(req.query);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      error: error.details[0].message
    });
  }
  next();
};

export const validateMarkAsRead = (req, res, next) => {
  const { error } = markAsReadSchema.validate(req.params);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      error: error.details[0].message
    });
  }
  next();
};

export const validateUnsubscribe = (req, res, next) => {
  const { error } = unsubscribeSchema.validate(req.params);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      error: error.details[0].message
    });
  }
  next();
};