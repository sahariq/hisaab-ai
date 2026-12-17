/**
 * Single source of demo market and screening data, shared by the price feed
 * (utils/marketDataService.js) and the database seed (scripts/seed-data.js).
 *
 * Illustrative values only: there is no free real-time PSX API, and the ratios are
 * plausible approximations, not figures from published financial statements.
 * Shariah status is NOT stored here; the seed derives it by running each company
 * through utils/shariahEngine.js, so it always reflects the KMI rules.
 *
 * kmi: [interest-bearing debt / assets, non-compliant investments / assets,
 *       non-compliant income / revenue, illiquid assets / assets, net liquid assets per share (Rs)]
 * `seed: true` marks stocks placed in the demo user's portfolio.
 */
const STOCKS = [
  ['MARI', 'Mari Petroleum Company Limited', 'Energy', 342.5, 2.5, 5234500, [0.02, 0.05, 0.02, 0.55, 40], true],
  ['ENGRO', 'Engro Corporation Limited', 'Fertilizer', 285.75, -1.55, 3421000, [0.30, 0.12, 0.03, 0.62, -20], true],
  ['HBL', 'Habib Bank Limited', 'Banking', 156.2, 0.65, 6789000, null, true],
  ['LUCK', 'Lucky Cement Limited', 'Cement', 925.0, 12.1, 2156000, [0.10, 0.08, 0.02, 0.70, 50], true],
  ['PSO', 'Pakistan State Oil Company', 'Energy', 198.4, -1.2, 4120000, [0.41, 0.05, 0.02, 0.30, 120], true],
  ['MCB', 'MCB Bank Limited', 'Banking', 172.8, -1.25, 2345000, null, true],
  ['OGDC', 'Oil & Gas Development Company', 'Energy', 88.6, 0.58, 4567000, [0.00, 0.20, 0.04, 0.40, 60], true],
  ['UBL', 'United Bank Limited', 'Banking', 196.0, 1.4, 3010000, null, true],
  ['BAHL', 'Bank Al-Habib Limited', 'Banking', 112.5, -0.35, 1890000, null, true],
  ['EFERT', 'Engro Fertilizers Limited', 'Fertilizer', 85.3, 0.9, 2780000, [0.18, 0.05, 0.01, 0.65, 10], true],
  ['FFC', 'Fauji Fertilizer Company', 'Fertilizer', 202.5, -0.5, 1234000, [0.29, 0.38, 0.06, 0.45, 80], false],
  ['PPL', 'Pakistan Petroleum Limited', 'Energy', 156.75, 2.25, 3456000, [0.00, 0.10, 0.03, 0.50, 45], false],
  ['DGKC', 'D.G. Khan Cement', 'Cement', 178.5, 1.5, 1567000, [0.39, 0.15, 0.02, 0.72, 20], false],
  ['CHCC', 'Cherat Cement', 'Cement', 89.5, -0.5, 2234000, [0.25, 0.03, 0.01, 0.75, 5], false],
  ['SYS', 'Systems Limited', 'Technology', 455.0, 6.8, 1980000, [0.02, 0.05, 0.03, 0.28, 90], false],
  ['MEBL', 'Meezan Bank Limited', 'Banking', 248.3, 2.1, 2650000, [0.00, 0.05, 0.02, 0.60, 0], false],
];

export const PSX_DEMO_STOCKS = STOCKS.map(([symbol, name, sector, price, change, volume, kmi, seed]) => ({
  symbol,
  name,
  sector,
  price,
  change,
  changePercent: +((change / (price - change)) * 100).toFixed(2),
  volume,
  seed: Boolean(seed),
  screening: kmi && {
    debtRatio: kmi[0],
    nonCompliantInvestmentsRatio: kmi[1],
    nonCompliantIncomeRatio: kmi[2],
    illiquidAssetsRatio: kmi[3],
    netLiquidAssetsPerShare: kmi[4],
  },
}));
