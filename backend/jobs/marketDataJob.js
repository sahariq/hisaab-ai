import cron from 'node-cron';
import { updateMarketData } from '../utils/marketDataService.js';

let marketDataJob = null;

export const startMarketDataJob = () => {
  try {
    // Run every 30 minutes
    marketDataJob = cron.schedule('*/30 * * * *', async () => {
      console.log('📊 Market data update job started');
      try {
        await updateMarketData();
        console.log('✅ Market data update job completed');
      } catch (error) {
        console.error('❌ Market data update job failed:', error);
      }
    });

    console.log('🚀 Market data job scheduled (every 30 minutes)');
    return true;
  } catch (error) {
    console.error('Error starting market data job:', error);
    return false;
  }
};

export const stopMarketDataJob = () => {
  try {
    if (marketDataJob) {
      marketDataJob.stop();
      console.log('⏹️ Market data job stopped');
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error stopping market data job:', error);
    return false;
  }
};

export const runMarketDataJobNow = async () => {
  try {
    console.log('🔄 Running market data update immediately');
    await updateMarketData();
    console.log('✅ Market data updated successfully');
    return true;
  } catch (error) {
    console.error('❌ Error updating market data:', error);
    return false;
  }
};

// Alternative: Run on startup and then every 30 minutes
export const initializeMarketDataJob = async () => {
  try {
    // Run immediately on startup
    console.log('📊 Initializing market data...');
    await updateMarketData();

    // Then schedule for every 30 minutes
    startMarketDataJob();

    return true;
  } catch (error) {
    console.error('Error initializing market data job:', error);
    return false;
  }
};
