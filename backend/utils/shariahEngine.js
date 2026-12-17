/**
 * Shariah screening based on the PSX KMI index methodology.
 *
 * A stock is compliant only if it passes ALL six screens:
 *   1. Business      core business is permissible
 *   2. Debt          interest-bearing debt / total assets        < 37%
 *   3. Investments   non-compliant investments / total assets    < 33%
 *   4. Income        non-compliant income / total revenue        < 5%
 *   5. Illiquidity   illiquid assets / total assets              >= 25%
 *   6. Net liquid    market price per share >= net liquid assets per share
 * Source: PSX KMI index brochure, https://www.psx.com.pk/psx/themes/psx/documents/BrochureKMI_Idx.pdf
 *
 * App statuses: HARAM = fails the business screen; DOUBTFUL = permissible business but fails a
 * financial screen (or data is missing); HALAL = passes everything.
 */
import pool from '../config/database.js';
import { toAppStatus, toDbStatus } from './shariahStatus.js';

const PROHIBITED_SECTORS = [
  'Banking',
  'Insurance',
  'Alcohol',
  'Pork',
  'Tobacco',
  'Gambling',
  'Entertainment',
  'Conventional Finance'
];

const PROHIBITED_KEYWORDS = [
  'bank', 'insurance', 'alcohol', 'beer', 'wine', 'liquor', 'pork', 'tobacco',
  'cigarette', 'gambling', 'casino', 'lottery', 'interest', 'riba', 'usury'
];

export const KMI_CRITERIA = Object.freeze({
  maxDebtToAssets: 0.37,
  maxNonCompliantInvestmentsToAssets: 0.33,
  maxNonCompliantIncomeToRevenue: 0.05,
  minIlliquidAssetsToAssets: 0.25,
});

// Full-fledged Islamic banks pass the business screen even though they sit in the Banking sector.
const ISLAMIC_BANK_SYMBOLS = new Set(['MEBL', 'BIPL', 'FABL']);
const ISLAMIC_FINANCE_PATTERN = /\b(islamic|islami|meezan)\b/i;

const isIslamicFinancialInstitution = (symbol, companyName) =>
  ISLAMIC_BANK_SYMBOLS.has(String(symbol).toUpperCase()) || ISLAMIC_FINANCE_PATTERN.test(companyName);

// Whole-word match so e.g. "riba" doesn't flag "Tribal Foods".
const containsWord = (text, word) => new RegExp(`\\b${word}\\b`, 'i').test(text);

const isNumber = (v) => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v));
const pct = (v) => `${(Number(v) * 100).toFixed(1)}%`;

export const performBusinessScreening = (symbol, companyData) => {
  const companyName = (companyData.companyName || symbol).toLowerCase();
  const sector = (companyData.sector || '').toLowerCase();

  if (isIslamicFinancialInstitution(symbol, companyName)) {
    return { status: 'PASS', reason: 'Islamic financial institution (exempt from conventional-finance exclusion)' };
  }

  for (const prohibited of PROHIBITED_SECTORS) {
    if (sector.includes(prohibited.toLowerCase())) {
      return { status: 'HARAM', reason: `Company operates in prohibited sector: ${prohibited}` };
    }
  }

  for (const keyword of PROHIBITED_KEYWORDS) {
    if (containsWord(companyName, keyword)) {
      return { status: 'HARAM', reason: `Company name contains prohibited keyword: ${keyword}` };
    }
  }

  return { status: 'PASS', reason: 'Business screening passed' };
};

/**
 * Run the five KMI financial screens.
 * @param {object} d
 * @param {number} [d.debtRatio]                    interest-bearing debt / total assets
 * @param {number} [d.nonCompliantInvestmentsRatio] non-compliant investments / total assets
 * @param {number} [d.nonCompliantIncomeRatio]      non-compliant income / total revenue
 * @param {number} [d.illiquidAssetsRatio]          illiquid assets / total assets
 * @param {number} [d.netLiquidAssetsPerShare]      PKR
 * @param {number} [d.marketPrice]                  PKR
 */
export const performFinancialScreening = (d = {}) => {
  const checks = [
    {
      criterion: 'Interest-bearing debt / total assets',
      limit: `< ${pct(KMI_CRITERIA.maxDebtToAssets)}`,
      value: d.debtRatio,
      pass: (v) => v < KMI_CRITERIA.maxDebtToAssets,
      format: pct,
    },
    {
      criterion: 'Non-compliant investments / total assets',
      limit: `< ${pct(KMI_CRITERIA.maxNonCompliantInvestmentsToAssets)}`,
      value: d.nonCompliantInvestmentsRatio,
      pass: (v) => v < KMI_CRITERIA.maxNonCompliantInvestmentsToAssets,
      format: pct,
    },
    {
      criterion: 'Non-compliant income / total revenue',
      limit: `< ${pct(KMI_CRITERIA.maxNonCompliantIncomeToRevenue)}`,
      value: d.nonCompliantIncomeRatio,
      pass: (v) => v < KMI_CRITERIA.maxNonCompliantIncomeToRevenue,
      format: pct,
    },
    {
      criterion: 'Illiquid assets / total assets',
      limit: `>= ${pct(KMI_CRITERIA.minIlliquidAssetsToAssets)}`,
      value: d.illiquidAssetsRatio,
      pass: (v) => v >= KMI_CRITERIA.minIlliquidAssetsToAssets,
      format: pct,
    },
    {
      criterion: 'Market price vs net liquid assets per share',
      limit: `price >= NLA/share${isNumber(d.netLiquidAssetsPerShare) ? ` (Rs ${Number(d.netLiquidAssetsPerShare).toFixed(2)})` : ''}`,
      value: isNumber(d.marketPrice) && isNumber(d.netLiquidAssetsPerShare) ? Number(d.marketPrice) : null,
      pass: (price) => price >= Number(d.netLiquidAssetsPerShare),
      format: (v) => `Rs ${Number(v).toFixed(2)}`,
    },
  ];

  const results = checks.map(({ criterion, limit, value, pass, format }) => {
    if (!isNumber(value)) return { criterion, limit, actual: null, result: 'missing' };
    const n = Number(value);
    return { criterion, limit, actual: format(n), result: pass(n) ? 'pass' : 'fail' };
  });

  const passed = results.filter((r) => r.result === 'pass').length;
  return {
    checks: results,
    violations: results.filter((r) => r.result === 'fail'),
    missing: results.filter((r) => r.result === 'missing').map((r) => r.criterion),
    // Share of the five financial screens passed (missing data counts as not passed).
    complianceScore: Math.round((passed / results.length) * 100),
  };
};

/**
 * Full screening decision for one company (pure; no database access).
 */
export const screenCompany = (symbol, companyData = {}) => {
  const business = performBusinessScreening(symbol, companyData);
  if (business.status === 'HARAM') {
    return { status: 'HARAM', complianceScore: 0, reason: business.reason, checks: [], violations: [], missing: [] };
  }

  const financial = performFinancialScreening(companyData);
  let status = 'HALAL';
  let reason = 'Passes all KMI screens';
  if (financial.violations.length > 0) {
    status = 'DOUBTFUL';
    reason = `Fails ${financial.violations.map((v) => v.criterion.toLowerCase()).join('; ')}`;
  } else if (financial.missing.length > 0) {
    status = 'DOUBTFUL';
    reason = `Insufficient financial data: ${financial.missing.join('; ')}`;
  }

  return { status, reason, ...financial };
};

/**
 * Dividends must be purified by the company's non-compliant income share.
 */
export const calculatePurificationAmount = (companyData) => {
  const ratio = isNumber(companyData.nonCompliantIncomeRatio) ? Number(companyData.nonCompliantIncomeRatio) : 0;
  const percentage = Math.min(ratio * 100, 100);
  const amount = ((Number(companyData.annualDividend) || 0) * percentage) / 100;
  return {
    amount: Math.round(amount * 100) / 100,
    percentage: Math.round(percentage * 100) / 100,
  };
};

const fromRow = (check) => ({
  symbol: check.symbol,
  companyName: check.company_name,
  status: toAppStatus(check.status),
  complianceScore: check.compliance_score,
  debtRatio: check.debt_ratio,
  nonCompliantInvestmentsRatio: check.noncompliant_investments_ratio,
  nonCompliantIncomeRatio: check.noncompliant_income_ratio,
  illiquidAssetsRatio: check.illiquid_assets_ratio,
  netLiquidAssetsPerShare: check.net_liquid_assets_per_share,
  purificationAmount: check.purification_amount,
  purificationPercentage: check.purification_percentage,
  sector: check.sector,
  kmi30Eligible: check.kmi_30_eligible,
  lastChecked: check.last_checked,
  nextReviewDate: check.next_review_date,
});

export const analyzeStockCompliance = async (symbol, companyData = {}) => {
  try {
    // Screening is a pure calculation over the stored ratios, so it is always re-run (no cache).
    const screening = screenCompany(symbol, companyData);
    const purification = calculatePurificationAmount(companyData);

    return {
      symbol: symbol.toUpperCase(),
      companyName: companyData.companyName || symbol,
      sector: companyData.sector || 'Unknown',
      status: screening.status,
      reason: screening.reason,
      complianceScore: screening.complianceScore,
      checks: screening.checks,
      violations: screening.violations,
      debtRatio: companyData.debtRatio ?? null,
      nonCompliantInvestmentsRatio: companyData.nonCompliantInvestmentsRatio ?? null,
      nonCompliantIncomeRatio: companyData.nonCompliantIncomeRatio ?? null,
      illiquidAssetsRatio: companyData.illiquidAssetsRatio ?? null,
      netLiquidAssetsPerShare: companyData.netLiquidAssetsPerShare ?? null,
      purificationAmount: purification.amount,
      purificationPercentage: purification.percentage,
      // Passing the KMI screens; index membership additionally depends on market-cap ranking.
      kmi30Eligible: screening.status === 'HALAL',
    };
  } catch (error) {
    console.error('Error analyzing stock compliance:', error);
    throw new Error(`Error analyzing stock compliance: ${error.message}`, { cause: error });
  }
};

export const storeComplianceCheck = async (symbol, c, db = pool) => {
  try {
    const result = await db.query(
      `INSERT INTO shariah_checks (
         symbol, company_name, status, compliance_score, debt_ratio,
         noncompliant_investments_ratio, noncompliant_income_ratio, illiquid_assets_ratio,
         net_liquid_assets_per_share, purification_amount, purification_percentage,
         sector, kmi_30_eligible, last_checked, next_review_date, created_at, updated_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, CURRENT_TIMESTAMP,
               CURRENT_TIMESTAMP + INTERVAL '7 days', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       ON CONFLICT (symbol) DO UPDATE SET
         company_name = EXCLUDED.company_name,
         status = EXCLUDED.status,
         compliance_score = EXCLUDED.compliance_score,
         debt_ratio = EXCLUDED.debt_ratio,
         noncompliant_investments_ratio = EXCLUDED.noncompliant_investments_ratio,
         noncompliant_income_ratio = EXCLUDED.noncompliant_income_ratio,
         illiquid_assets_ratio = EXCLUDED.illiquid_assets_ratio,
         net_liquid_assets_per_share = EXCLUDED.net_liquid_assets_per_share,
         purification_amount = EXCLUDED.purification_amount,
         purification_percentage = EXCLUDED.purification_percentage,
         sector = EXCLUDED.sector,
         kmi_30_eligible = EXCLUDED.kmi_30_eligible,
         last_checked = CURRENT_TIMESTAMP,
         next_review_date = CURRENT_TIMESTAMP + INTERVAL '7 days',
         updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [
        symbol.toUpperCase(),
        c.companyName,
        toDbStatus(c.status),
        c.complianceScore,
        c.debtRatio ?? null,
        c.nonCompliantInvestmentsRatio ?? null,
        c.nonCompliantIncomeRatio ?? null,
        c.illiquidAssetsRatio ?? null,
        c.netLiquidAssetsPerShare ?? null,
        c.purificationAmount || 0,
        c.purificationPercentage || 0,
        c.sector,
        c.kmi30Eligible || false,
      ]
    );
    return result.rows[0];
  } catch (error) {
    console.error('Error storing compliance check:', error);
    throw new Error(`Error storing compliance check: ${error.message}`, { cause: error });
  }
};

export const getComplianceStatus = async (symbol) => {
  try {
    const result = await pool.query('SELECT * FROM shariah_checks WHERE symbol = $1', [symbol.toUpperCase()]);
    return result.rows.length ? fromRow(result.rows[0]) : null;
  } catch (error) {
    console.error('Error getting compliance status:', error);
    throw new Error(`Error getting compliance status: ${error.message}`, { cause: error });
  }
};
