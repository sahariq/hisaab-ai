import Joi from 'joi';

export const createPortfolioSchema = Joi.object({
  name: Joi.string()
    .min(2)
    .max(255)
    .required()
    .messages({
      'string.min': 'Portfolio name must be at least 2 characters',
      'any.required': 'Portfolio name is required'
    }),
  description: Joi.string()
    .max(1000)
    .optional()
});

export const updatePortfolioSchema = Joi.object({
  name: Joi.string()
    .min(2)
    .max(255)
    .optional(),
  description: Joi.string()
    .max(1000)
    .optional()
});

export const createHoldingSchema = Joi.object({
  symbol: Joi.string()
    .pattern(/^[A-Za-z0-9]{2,10}$/)
    .uppercase()
    .required()
    .messages({
      'string.pattern.base': 'Symbol must be 2-10 letters or digits (e.g. HBL, ENGRO)',
      'any.required': 'Symbol is required'
    }),
  companyName: Joi.string()
    .max(255)
    .optional(),
  sector: Joi.string()
    .max(100)
    .optional(),
  shares: Joi.number()
    .positive()
    .required()
    .messages({
      'number.positive': 'Shares must be a positive number',
      'any.required': 'Shares is required'
    }),
  avgCost: Joi.number()
    .positive()
    .required()
    .messages({
      'number.positive': 'Average cost must be a positive number',
      'any.required': 'Average cost is required'
    }),
  currentPrice: Joi.number()
    .positive()
    .required()
    .messages({
      'number.positive': 'Current price must be a positive number',
      'any.required': 'Current price is required'
    })
});

export const updateHoldingSchema = Joi.object({
  shares: Joi.number()
    .positive()
    .optional(),
  avgCost: Joi.number()
    .positive()
    .optional(),
  currentPrice: Joi.number()
    .positive()
    .optional()
});

export const createTransactionSchema = Joi.object({
  holdingId: Joi.number()
    .optional(),
  symbol: Joi.string()
    .pattern(/^[A-Za-z0-9]{2,10}$/)
    .uppercase()
    .required(),
  action: Joi.string()
    .valid('BUY', 'SELL')
    .required(),
  quantity: Joi.number()
    .positive()
    .required(),
  price: Joi.number()
    .positive()
    .required(),
  transactionDate: Joi.date()
    .required(),
  notes: Joi.string()
    .max(500)
    .optional()
});
