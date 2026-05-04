// Re-exports from utils/marketDataService with aliases that controllers/jobs expect
import {
  fetchLivePrice,
  fetchKSE100Index,
  fetchTopMovers,
  updateMarketData,
  getHistoricalData,
  getMarketStats,
} from '../utils/marketDataService.js';

export { updateMarketData };
export { getMarketStats };

// Aliases
export const getLivePrice = fetchLivePrice;
export const getKSE100Index = fetchKSE100Index;
export const getKMI30Index = fetchKSE100Index;   // no separate KMI30 in utils
export const getTopMovers = fetchTopMovers;
export const getHistoricalPrices = getHistoricalData;

// getSectorPerformance stub — not implemented in utils yet
export const getSectorPerformance = async () => ({
  sectors: [],
  message: 'Sector performance data coming soon',
});
