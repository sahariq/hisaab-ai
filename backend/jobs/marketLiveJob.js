import cron from 'node-cron';
import { broadcastMarketPrices } from '../utils/realtimeService.js';

let marketLiveJob = null;

/**
 * Start market live price broadcast job
 * Broadcasts every 10 seconds
 */
export const startMarketLiveJob = () => {
  try {
    // Run every 10 seconds
    marketLiveJob = cron.schedule('*/10 * * * * *', async () => {
      try {
        await broadcastMarketPrices();
      } catch (error) {
        console.error('❌ Market live job failed:', error);
      }
    });

    console.log('🚀 Market live broadcast job scheduled (every 10 seconds)');
    return true;
  } catch (error) {
    console.error('Error starting market live job:', error);
    return false;
  }
};

/**
 * Stop market live price broadcast job
 */
export const stopMarketLiveJob = () => {
  try {
    if (marketLiveJob) {
      marketLiveJob.stop();
      console.log('⏹️ Market live job stopped');
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error stopping market live job:', error);
    return false;
  }
};

/**
 * Run market live job immediately
 */
export const runMarketLiveJobNow = async () => {
  try {
    console.log('🔄 Running market live broadcast immediately');
    await broadcastMarketPrices();
    console.log('✅ Market live broadcast completed');
    return true;
  } catch (error) {
    console.error('❌ Error running market live job:', error);
    return false;
  }
};

export default {
  startMarketLiveJob,
  stopMarketLiveJob,
  runMarketLiveJobNow
};
