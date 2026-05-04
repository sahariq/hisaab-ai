import 'express-async-errors';
import express from 'express';
import http from 'http';
import dotenv from 'dotenv';

dotenv.config();

import { helmetMiddleware, corsMiddleware, noSniff, noPoweredBy } from './middleware/security.js';
import { sanitizeAll } from './middleware/sanitize.js';
import { requestLogger } from './middleware/requestLogger.js';
import { errorLogger } from './middleware/errorLogger.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { authRateLimiter, defaultRateLimiter } from './middleware/rateLimiter.js';
import logger from './utils/logger.js';

import { swaggerUi, specs } from './swagger/swaggerConfig.js';
import { connectRedis } from './config/redis.js';
import { initializeSocket } from './config/socket.js';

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

import { initializeMarketDataJob } from './jobs/marketDataJob.js';
import { initComplianceCheckJob } from './jobs/complianceCheckJob.js';
import { initPriceUpdateJob } from './jobs/priceUpdateJob.js';
import { startMarketLiveJob } from './jobs/marketLiveJob.js';
import { initializePurificationAlertJob } from './jobs/purificationAlertJob.js';
import { initPurificationReminderJob } from './jobs/purificationReminderJob.js';

const PORT = process.env.PORT || 5000;
const app = express();
const httpServer = http.createServer(app);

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
if (process.env.NODE_ENV !== 'production') {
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
app.use('/api/auth', authRateLimiter, authRoutes);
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

// ── Socket.io ─────────────────────────────────────────────────────────────────
initializeSocket(httpServer);

// ── Service initialization ────────────────────────────────────────────────────
const initializeServices = async () => {
  try {
    await connectRedis();
    logger.info('Redis connected');

    await initializeMarketDataJob();
    startMarketLiveJob();
    initializePurificationAlertJob();
    initPriceUpdateJob();
    initComplianceCheckJob();
    initPurificationReminderJob();
    logger.info('All background jobs started');
  } catch (error) {
    logger.error('Service initialization error', { error: error.message, stack: error.stack });
  }
};

// ── Graceful shutdown ─────────────────────────────────────────────────────────
const shutdown = (signal) => {
  logger.info(`${signal} received — shutting down gracefully`);

  httpServer.close((err) => {
    if (err) {
      logger.error('Error during shutdown', { error: err.message });
      process.exit(1);
    }

    logger.info('HTTP server closed');
    process.exit(0);
  });

  // Force-kill after 15 s if connections hang
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 15_000);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception', { error: err.message, stack: err.stack });
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection', { reason: String(reason) });
  process.exit(1);
});

// ── Start ─────────────────────────────────────────────────────────────────────
httpServer.listen(PORT, async () => {
  logger.info(`HisaabAI server started on port ${PORT}`, {
    port: PORT,
    env: process.env.NODE_ENV || 'development',
    pid: process.pid,
  });

  await initializeServices();
});

export default app;
