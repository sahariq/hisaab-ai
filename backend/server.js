import http from 'http';
import dotenv from 'dotenv';

dotenv.config();

import app from './app.js';
import logger from './utils/logger.js';
import { connectRedis } from './config/redis.js';
import { initializeSocket } from './config/socket.js';
import { initializeMarketDataJob } from './jobs/marketDataJob.js';
import { initComplianceCheckJob } from './jobs/complianceCheckJob.js';
import { initPriceUpdateJob } from './jobs/priceUpdateJob.js';
import { startMarketLiveJob } from './jobs/marketLiveJob.js';
import { initializePurificationAlertJob } from './jobs/purificationAlertJob.js';
import { initPurificationReminderJob } from './jobs/purificationReminderJob.js';

const PORT = process.env.PORT || 5000;
const httpServer = http.createServer(app);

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

