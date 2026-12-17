import { describe, it, expect } from '@jest/globals';
import {
  performBusinessScreening,
  performFinancialScreening,
  calculatePurificationAmount,
} from '../../utils/shariahEngine.js';

describe('performBusinessScreening', () => {
  it('passes a cement company', () => {
    expect(performBusinessScreening('LUCK', { companyName: 'Lucky Cement', sector: 'Cement' }).status).toBe('PASS');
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

describe('performFinancialScreening', () => {
  const compliant = { debtRatio: 0.2, interestIncomeRatio: 0.01, cashReserveRatio: 0.4, nonCompliantIncome: 0.0 };

  it('reports no violations for a compliant company', () => {
    const result = performFinancialScreening(compliant);
    expect(result.violations).toHaveLength(0);
    expect(result.complianceScore).toBe(100);
  });

  it('flags debt above the 33% threshold', () => {
    const result = performFinancialScreening({ ...compliant, debtRatio: 0.45 });
    expect(result.violations.map((v) => v.criterion)).toEqual(['Debt-to-Equity Ratio']);
    expect(result.complianceScore).toBe(80);
  });

  it('treats exactly-at-threshold values as compliant', () => {
    expect(performFinancialScreening({ ...compliant, debtRatio: 0.33, interestIncomeRatio: 0.05 }).violations).toHaveLength(0);
  });

  it('never returns a negative score', () => {
    const result = performFinancialScreening({ debtRatio: 0.9, interestIncomeRatio: 0.5, cashReserveRatio: 0, nonCompliantIncome: 0.5 });
    expect(result.violations).toHaveLength(4);
    expect(result.complianceScore).toBeGreaterThanOrEqual(0);
  });
});

describe('calculatePurificationAmount', () => {
  it('purifies the interest-income share of dividends', () => {
    const result = calculatePurificationAmount({ annualDividend: 10000 }, { interestIncomeRatio: 0.03, nonCompliantIncome: 0 });
    expect(result).toEqual({ amount: 300, percentage: 3 });
  });

  it('uses whichever impure ratio is larger', () => {
    const result = calculatePurificationAmount({ annualDividend: 10000 }, { interestIncomeRatio: 0.02, nonCompliantIncome: 0.04 });
    expect(result.amount).toBe(400);
  });

  it('is zero for a fully clean company or no dividend', () => {
    expect(calculatePurificationAmount({ annualDividend: 10000 }, { interestIncomeRatio: 0, nonCompliantIncome: 0 }).amount).toBe(0);
    expect(calculatePurificationAmount({}, { interestIncomeRatio: 0.05, nonCompliantIncome: 0 }).amount).toBe(0);
  });
});
