import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import 'express-async-errors';
import dotenv from 'dotenv';
import http from 'http';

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
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { connectRedis } from './config/redis.js';
import { initializeMarketDataJob } from './jobs/marketDataJob.js';
import { initComplianceCheckJob } from './jobs/complianceCheckJob.js';
import { initPriceUpdateJob } from './jobs/priceUpdateJob.js';
import { initializeSocket } from './config/socket.js';
import { startMarketLiveJob } from './jobs/marketLiveJob.js';
import { initializePurificationAlertJob } from './jobs/purificationAlertJob.js';
import { initPurificationReminderJob } from './jobs/purificationReminderJob.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Create HTTP server for Socket.io
const httpServer = http.createServer(app);

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Initialize Socket.io
initializeSocket(httpServer);

// Initialize Redis and Market Data Job
const initializeServices = async () => {
  try {
    await connectRedis();
    await initializeMarketDataJob();
    startMarketLiveJob();
    initializePurificationAlertJob();
    initPriceUpdateJob();
    initComplianceCheckJob();
    initPurificationReminderJob();
  } catch (error) {
    console.error('Error initializing services:', error);
  }
};

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/portfolio', portfolioRoutes);
app.use('/api/holdings', holdingsRoutes);
app.use('/api/shariah', shariahRoutes);
app.use('/api/purification', purificationRoutes);
app.use('/api/market', marketRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/visualization', visualizationRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/notifications', notificationRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
httpServer.listen(PORT, async () => {
  console.log(`🚀 HisaabAI Backend Server running on port ${PORT}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔐 JWT Expiry: ${process.env.JWT_EXPIRY || '7d'}`);
  console.log(`🔌 WebSocket server initialized`);
  
  // Initialize services
  await initializeServices();
});

export default app;
