// Controller-facing market data API. Thin layer over utils/marketDataService.
import { pool } from '../config/database.js';
import {
  fetchLivePrice,
  fetchKSE100Index,
  fetchKMI30Index,
  fetchTopMovers,
  updateMarketData,
  getHistoricalData,
  getMarketStats,
} from '../utils/marketDataService.js';

export { updateMarketData, getMarketStats };

export const getLivePrice = fetchLivePrice;
export const getKSE100Index = fetchKSE100Index;
export const getKMI30Index = fetchKMI30Index;
export const getTopMovers = fetchTopMovers;
export const getHistoricalPrices = getHistoricalData;

/**
 * Average daily % change per sector, from the latest price of each listed company.
 * @returns {Promise<Array<{sector: string, avg_change: string, company_count: string}>>}
 */
export const getSectorPerformance = async () => {
  const { rows } = await pool.query(`
    SELECT c.sector,
           ROUND(AVG(latest.change_percentage), 2) AS avg_change,
           COUNT(*) AS company_count
    FROM companies c
    JOIN LATERAL (
      SELECT change_percentage
      FROM market_data md
      WHERE md.symbol = c.symbol
      ORDER BY md.last_updated DESC
      LIMIT 1
    ) latest ON true
    GROUP BY c.sector
    ORDER BY avg_change DESC
  `);
  return rows;
};
