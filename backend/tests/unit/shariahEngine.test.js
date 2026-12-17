import { describe, it, expect } from '@jest/globals';
import {
  KMI_CRITERIA,
  performBusinessScreening,
  performFinancialScreening,
  screenCompany,
  calculatePurificationAmount,
} from '../../utils/shariahEngine.js';
import { PSX_DEMO_STOCKS } from '../../data/psxDemoData.js';

// A company that passes every KMI financial screen.
const compliant = {
  companyName: 'Lucky Cement',
  sector: 'Cement',
  debtRatio: 0.10,
  nonCompliantInvestmentsRatio: 0.08,
  nonCompliantIncomeRatio: 0.02,
  illiquidAssetsRatio: 0.70,
  netLiquidAssetsPerShare: 50,
  marketPrice: 925,
};

describe('performBusinessScreening', () => {
  it('passes a cement company', () => {
    expect(performBusinessScreening('LUCK', compliant).status).toBe('PASS');
  });

  it('rejects conventional banks by sector', () => {
    const result = performBusinessScreening('HBL', { companyName: 'Habib Bank Limited', sector: 'Banking' });
    expect(result.status).toBe('HARAM');
    expect(result.reason).toMatch(/Banking/);
  });

  it('rejects by prohibited keyword in the company name', () => {
    expect(performBusinessScreening('XYZ', { companyName: 'National Tobacco Co', sector: 'Consumer' }).status).toBe('HARAM');
  });

  it('matches keywords as whole words ("riba" must not flag "Tribal")', () => {
    expect(performBusinessScreening('TRBL', { companyName: 'Tribal Foods', sector: 'Food' }).status).toBe('PASS');
  });

  it.each([
    ['MEBL', 'Meezan Bank Limited'],
    ['BIPL', 'BankIslami Pakistan'],
    ['XYZ', 'Dubai Islamic Bank Pakistan'],
  ])('exempts Islamic bank %s (%s) from the banking exclusion', (symbol, companyName) => {
    expect(performBusinessScreening(symbol, { companyName, sector: 'Banking' }).status).toBe('PASS');
  });
});

describe('performFinancialScreening (KMI thresholds)', () => {
  it('uses the published PSX KMI thresholds', () => {
    expect(KMI_CRITERIA).toEqual({
      maxDebtToAssets: 0.37,
      maxNonCompliantInvestmentsToAssets: 0.33,
      maxNonCompliantIncomeToRevenue: 0.05,
      minIlliquidAssetsToAssets: 0.25,
    });
  });

  it('passes all five screens for a compliant company', () => {
    const result = performFinancialScreening(compliant);
    expect(result.checks.map((c) => c.result)).toEqual(['pass', 'pass', 'pass', 'pass', 'pass']);
    expect(result.complianceScore).toBe(100);
  });

  it.each([
    ['debtRatio', 0.37, 'Interest-bearing debt / total assets'],
    ['nonCompliantInvestmentsRatio', 0.33, 'Non-compliant investments / total assets'],
    ['nonCompliantIncomeRatio', 0.05, 'Non-compliant income / total revenue'],
  ])('fails %s at exactly the %p ceiling (limit is strict "<")', (field, value, criterion) => {
    const result = performFinancialScreening({ ...compliant, [field]: value });
    expect(result.violations.map((v) => v.criterion)).toEqual([criterion]);
    expect(result.complianceScore).toBe(80);
  });

  it('passes debt just under the ceiling (36.99%)', () => {
    expect(performFinancialScreening({ ...compliant, debtRatio: 0.3699 }).violations).toHaveLength(0);
  });

  it('passes illiquid assets at exactly 25% and fails just below', () => {
    expect(performFinancialScreening({ ...compliant, illiquidAssetsRatio: 0.25 }).violations).toHaveLength(0);
    expect(performFinancialScreening({ ...compliant, illiquidAssetsRatio: 0.2499 }).violations[0].criterion)
      .toBe('Illiquid assets / total assets');
  });

  it('fails when the share trades below its net liquid assets per share', () => {
    const result = performFinancialScreening({ ...compliant, netLiquidAssetsPerShare: 120, marketPrice: 100 });
    expect(result.violations[0].criterion).toBe('Market price vs net liquid assets per share');
  });

  it('reports missing data separately instead of inventing a violation', () => {
    const result = performFinancialScreening({ debtRatio: 0.1 });
    expect(result.violations).toHaveLength(0);
    expect(result.missing).toHaveLength(4);
    expect(result.complianceScore).toBe(20);
  });
});

describe('screenCompany', () => {
  it('is HALAL only when every screen passes', () => {
    expect(screenCompany('LUCK', compliant).status).toBe('HALAL');
  });

  it('is DOUBTFUL for a permissible business that fails a financial screen', () => {
    const result = screenCompany('PSO', { ...compliant, debtRatio: 0.41 });
    expect(result.status).toBe('DOUBTFUL');
    expect(result.reason).toMatch(/interest-bearing debt/i);
  });

  it('is DOUBTFUL (not HALAL) when financial data is missing', () => {
    const result = screenCompany('NEW', { companyName: 'New Listing Ltd', sector: 'Textile' });
    expect(result.status).toBe('DOUBTFUL');
    expect(result.reason).toMatch(/Insufficient financial data/);
  });

  it('is HARAM when the business screen fails, regardless of ratios', () => {
    expect(screenCompany('HBL', { ...compliant, companyName: 'Habib Bank', sector: 'Banking' }).status).toBe('HARAM');
  });

  it('classifies the demo dataset as documented', () => {
    const status = Object.fromEntries(
      PSX_DEMO_STOCKS.map((s) => [s.symbol, screenCompany(s.symbol, { companyName: s.name, sector: s.sector, marketPrice: s.price, ...(s.screening || {}) }).status])
    );
    expect(status).toMatchObject({ LUCK: 'HALAL', MEBL: 'HALAL', PSO: 'DOUBTFUL', FFC: 'DOUBTFUL', HBL: 'HARAM' });
  });
});

describe('calculatePurificationAmount', () => {
  it('purifies the non-compliant income share of dividends', () => {
    expect(calculatePurificationAmount({ annualDividend: 10000, nonCompliantIncomeRatio: 0.03 })).toEqual({ amount: 300, percentage: 3 });
  });

  it('is zero without impure income or without a dividend', () => {
    expect(calculatePurificationAmount({ annualDividend: 10000, nonCompliantIncomeRatio: 0 }).amount).toBe(0);
    expect(calculatePurificationAmount({ nonCompliantIncomeRatio: 0.05 }).amount).toBe(0);
  });
});
