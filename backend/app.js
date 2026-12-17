import 'express-async-errors';
import express from 'express';
import dotenv from 'dotenv';

dotenv.config();

import { helmetMiddleware, corsMiddleware, noSniff, noPoweredBy } from './middleware/security.js';
import { sanitizeAll } from './middleware/sanitize.js';
import { requestLogger } from './middleware/requestLogger.js';
import { errorLogger } from './middleware/errorLogger.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { defaultRateLimiter } from './middleware/rateLimiter.js';
import logger from './utils/logger.js';

import { swaggerUi, specs } from './swagger/swaggerConfig.js';

import authRoutes from './routes/authRoutes.js';
import portfolioRoutes from './routes/portfolioRoutes.js';
import holdingsRoutes from './routes/holdingsRoutes.js';
import shariahRoutes from './routes/shariahRoutes.js';
import purificationRoutes from './routes/purificationRoutes.js';
import marketRoutes from './routes/marketRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import visualizationRoutes from './routes/visualizationRoutes.js';
import exportRoutes from './routes/exportRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';


// Express app only — no network listener, sockets or cron jobs, so tests can import it.
const app = express();

// ── Security ──────────────────────────────────────────────────────────────────
app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(noSniff);
app.use(noPoweredBy);

// ── Body parsing ──────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Input sanitization ────────────────────────────────────────────────────────
app.use(sanitizeAll);

// ── Request logging ───────────────────────────────────────────────────────────
app.use(requestLogger);

// ── Swagger UI ────────────────────────────────────────────────────────────────
// Docs are on in development; set ENABLE_API_DOCS=true to expose them in production (e.g. the public demo).
if (process.env.NODE_ENV !== 'production' || process.env.ENABLE_API_DOCS === 'true') {
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(specs, { explorer: true }));
  logger.info('Swagger UI available at /api/docs');
}

// ── Health check (no rate limit, no auth) ────────────────────────────────────
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0',
  });
});

// ── API Routes ────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);            // authRateLimiter applied to login/register inside
app.use('/api/portfolio', defaultRateLimiter, portfolioRoutes);
app.use('/api/holdings', defaultRateLimiter, holdingsRoutes);
app.use('/api/shariah', defaultRateLimiter, shariahRoutes);
app.use('/api/purification', defaultRateLimiter, purificationRoutes);
app.use('/api/market', marketRoutes);       // marketRateLimiter applied per-route inside
app.use('/api/ai', aiRoutes);               // aiRateLimiter applied per-route inside
app.use('/api/visualization', defaultRateLimiter, visualizationRoutes);
app.use('/api/export', exportRoutes);       // exportRateLimiter applied per-route inside
app.use('/api/notifications', defaultRateLimiter, notificationRoutes);

// ── Error handling ────────────────────────────────────────────────────────────
app.use(notFoundHandler);
app.use(errorLogger);
app.use(errorHandler);

export default app;
