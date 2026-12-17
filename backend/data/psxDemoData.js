/**
 * Single source of demo market data, shared by the price feed (utils/marketDataService.js)
 * and the database seed (scripts/seed-data.js) so prices agree everywhere.
 * Illustrative values only; there is no free real-time PSX API.
 * `seed: true` marks stocks placed in the demo user's portfolio.
 */
export const PSX_DEMO_STOCKS = [
  { symbol: 'MARI', name: 'Mari Petroleum Company Limited', sector: 'Energy', status: 'HALAL', price: 342.5, change: 2.5, volume: 5234500, seed: true },
  { symbol: 'ENGRO', name: 'Engro Corporation Limited', sector: 'Fertilizer', status: 'HALAL', price: 285.75, change: -1.55, volume: 3421000, seed: true },
  { symbol: 'HBL', name: 'Habib Bank Limited', sector: 'Banking', status: 'HARAM', price: 156.2, change: 0.65, volume: 6789000, seed: true },
  { symbol: 'LUCK', name: 'Lucky Cement Limited', sector: 'Cement', status: 'HALAL', price: 925.0, change: 12.1, volume: 2156000, seed: true },
  { symbol: 'PSO', name: 'Pakistan State Oil Company', sector: 'Energy', status: 'HALAL', price: 198.4, change: -1.2, volume: 4120000, seed: true },
  { symbol: 'MCB', name: 'MCB Bank Limited', sector: 'Banking', status: 'HARAM', price: 172.8, change: -1.25, volume: 2345000, seed: true },
  { symbol: 'OGDC', name: 'Oil & Gas Development Company', sector: 'Energy', status: 'HALAL', price: 88.6, change: 0.58, volume: 4567000, seed: true },
  { symbol: 'UBL', name: 'United Bank Limited', sector: 'Banking', status: 'HARAM', price: 196.0, change: 1.4, volume: 3010000, seed: true },
  { symbol: 'BAHL', name: 'Bank Al-Habib Limited', sector: 'Banking', status: 'HARAM', price: 112.5, change: -0.35, volume: 1890000, seed: true },
  { symbol: 'EFERT', name: 'Engro Fertilizers Limited', sector: 'Fertilizer', status: 'HALAL', price: 85.3, change: 0.9, volume: 2780000, seed: true },
  { symbol: 'FFC', name: 'Fauji Fertilizer Company', sector: 'Fertilizer', status: 'HALAL', price: 202.5, change: -0.5, volume: 1234000 },
  { symbol: 'PPL', name: 'Pakistan Petroleum Limited', sector: 'Energy', status: 'HALAL', price: 156.75, change: 2.25, volume: 3456000 },
  { symbol: 'DGKC', name: 'D.G. Khan Cement', sector: 'Cement', status: 'HALAL', price: 178.5, change: 1.5, volume: 1567000 },
  { symbol: 'CHCC', name: 'Cherat Cement', sector: 'Cement', status: 'HALAL', price: 89.5, change: -0.5, volume: 2234000 },
  { symbol: 'SYS', name: 'Systems Limited', sector: 'Technology', status: 'HALAL', price: 455.0, change: 6.8, volume: 1980000 },
  { symbol: 'MEBL', name: 'Meezan Bank Limited', sector: 'Banking', status: 'HALAL', price: 248.3, change: 2.1, volume: 2650000 },
].map((s) => ({ ...s, changePercent: +((s.change / (s.price - s.change)) * 100).toFixed(2) }));
