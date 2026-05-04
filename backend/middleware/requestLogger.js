import logger from '../utils/logger.js';

const SKIP_PATHS = new Set(['/health', '/favicon.ico']);

export const requestLogger = (req, res, next) => {
  if (SKIP_PATHS.has(req.path)) return next();

  const startAt = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startAt) / 1e6;
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';

    logger[level]('HTTP request', {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      durationMs: durationMs.toFixed(2),
      ip: req.ip || req.headers['x-forwarded-for']?.split(',')[0]?.trim(),
      userId: req.user?.userId ?? null,
      userAgent: req.headers['user-agent'],
      contentLength: res.get('Content-Length') ?? null,
    });
  });

  next();
};
