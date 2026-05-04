import logger from '../utils/logger.js';

export const errorLogger = (err, req, res, next) => {
  const status = err.status || err.statusCode || 500;

  logger.error('Unhandled error', {
    message: err.message,
    stack: err.stack,
    status,
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userId: req.user?.userId ?? null,
    body: process.env.NODE_ENV !== 'production' ? req.body : undefined,
  });

  next(err);
};
