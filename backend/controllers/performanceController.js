// Performance endpoints live in visualizationController
export {
  getPortfolioPerformance,
  getPortfolioAllocation,
  getPortfolioStatistics,
} from './visualizationController.js';

// getBenchmark doesn't exist yet — provide a stub
export const getBenchmark = async (req, res) => {
  res.json({
    success: true,
    data: {
      portfolioReturn: 0,
      kse100Return: 0,
      kmi30Return: 0,
      message: 'Benchmark comparison not yet implemented',
    },
  });
};
