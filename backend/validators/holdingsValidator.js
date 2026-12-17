import Joi from 'joi';

export const createHoldingSchema = Joi.object({
  symbol: Joi.string()
    .pattern(/^[A-Za-z0-9]{2,10}$/)
    .uppercase()
    .required()
    .messages({
      'string.pattern.base': 'Symbol must be 2-10 letters or digits (e.g. HBL, ENGRO)',
      'string.uppercase': 'Symbol must be uppercase',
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
    .precision(4)
    .required()
    .messages({
      'number.positive': 'Shares must be a positive number',
      'any.required': 'Shares is required'
    }),
  avgCost: Joi.number()
    .positive()
    .precision(2)
    .required()
    .messages({
      'number.positive': 'Average cost must be a positive number',
      'any.required': 'Average cost is required'
    }),
  currentPrice: Joi.number()
    .positive()
    .precision(2)
    .optional()
    .messages({
      'number.positive': 'Current price must be a positive number'
    }),
  dividendYield: Joi.number()
    .min(0)
    .max(100)
    .precision(2)
    .optional()
});

export const updateHoldingSchema = Joi.object({
  shares: Joi.number()
    .positive()
    .precision(4)
    .optional(),
  avgCost: Joi.number()
    .positive()
    .precision(2)
    .optional(),
  currentPrice: Joi.number()
    .positive()
    .precision(2)
    .optional(),
  dividendYield: Joi.number()
    .min(0)
    .max(100)
    .precision(2)
    .optional()
}).min(1).messages({
  'object.min': 'At least one field must be provided for update'
});

export const bulkImportSchema = Joi.object({
  holdings: Joi.array()
    .items(
      Joi.object({
        symbol: Joi.string()
          .pattern(/^[A-Za-z0-9]{2,10}$/)
          .uppercase()
          .required(),
        companyName: Joi.string()
          .max(255)
          .optional(),
        sector: Joi.string()
          .max(100)
          .optional(),
        shares: Joi.number()
          .positive()
          .precision(4)
          .required(),
        avgCost: Joi.number()
          .positive()
          .precision(2)
          .required(),
        currentPrice: Joi.number()
          .positive()
          .precision(2)
          .optional(),
        dividendYield: Joi.number()
          .min(0)
          .max(100)
          .precision(2)
          .optional()
      })
    )
    .min(1)
    .required()
    .messages({
      'array.min': 'At least one holding must be provided',
      'any.required': 'Holdings array is required'
    })
});
