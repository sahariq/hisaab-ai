import pool from '../config/database.js';
import { toAppStatus, toDbStatus } from './shariahStatus.js';

// Business screening - prohibited sectors and activities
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

// KMI-30 Financial Screening Criteria
const KMI_30_CRITERIA = {
  maxDebtRatio: 0.33,           // Debt-to-Equity < 33%
  maxInterestIncomeRatio: 0.05, // Interest income < 5% of revenue
  minCashReserveRatio: 0.33,    // Cash reserves > 33% of market cap
  maxNonCompliantIncome: 0.05   // Non-compliant income < 5%
};

export const analyzeStockCompliance = async (symbol, companyData = {}) => {
  try {
    // Check if already analyzed
    const existingCheck = await pool.query(
      'SELECT * FROM shariah_checks WHERE symbol = $1',
      [symbol.toUpperCase()]
    );

    if (existingCheck.rows.length > 0) {
      const check = existingCheck.rows[0];
      // Return cached result if checked within last 7 days
      const lastChecked = new Date(check.last_checked);
      const daysSinceCheck = (Date.now() - lastChecked.getTime()) / (1000 * 60 * 60 * 24);
      
      if (daysSinceCheck < 7) {
        return {
          symbol: check.symbol,
          companyName: check.company_name,
          status: toAppStatus(check.status),
          complianceScore: check.compliance_score,
          debtRatio: check.debt_ratio,
          interestIncomeRatio: check.interest_income_ratio,
          cashReserveRatio: check.cash_reserve_ratio,
          purificationAmount: check.purification_amount,
          purificationPercentage: check.purification_percentage,
          sector: check.sector,
          kmi30Eligible: check.kmi_30_eligible,
          lastChecked: check.last_checked,
          cached: true
        };
      }
    }

    // Perform business screening
    const businessScreening = performBusinessScreening(symbol, companyData);

    if (businessScreening.status === 'HARAM') {
      return {
        symbol: symbol.toUpperCase(),
        companyName: companyData.companyName || symbol,
        status: 'HARAM',
        complianceScore: 0,
        reason: businessScreening.reason,
        sector: companyData.sector || 'Unknown',
        kmi30Eligible: false,
        cached: false
      };
    }

    // Perform financial screening
    const financialScreening = performFinancialScreening(companyData);

    // Determine overall status
    let overallStatus = 'HALAL';
    let complianceScore = 100;

    if (financialScreening.violations.length > 0) {
      overallStatus = 'DOUBTFUL';
      complianceScore = calculateComplianceScore(financialScreening);
    }

    // Calculate purification amount
    const purificationData = calculatePurificationAmount(
      companyData,
      financialScreening
    );

    return {
      symbol: symbol.toUpperCase(),
      companyName: companyData.companyName || symbol,
      status: overallStatus,
      complianceScore,
      debtRatio: financialScreening.debtRatio,
      interestIncomeRatio: financialScreening.interestIncomeRatio,
      cashReserveRatio: financialScreening.cashReserveRatio,
      purificationAmount: purificationData.amount,
      purificationPercentage: purificationData.percentage,
      sector: companyData.sector || 'Unknown',
      kmi30Eligible: overallStatus === 'HALAL' && complianceScore >= 90,
      violations: financialScreening.violations,
      cached: false
    };
  } catch (error) {
    console.error('Error analyzing stock compliance:', error);
    throw new Error(`Error analyzing stock compliance: ${error.message}`, { cause: error });
  }
};

// Full-fledged Islamic banks are KMI-30 eligible even though they sit in the Banking sector.
const ISLAMIC_BANK_SYMBOLS = new Set(['MEBL', 'BIPL', 'FABL']);
const ISLAMIC_FINANCE_PATTERN = /\b(islamic|islami|meezan)\b/i;

const isIslamicFinancialInstitution = (symbol, companyName) =>
  ISLAMIC_BANK_SYMBOLS.has(String(symbol).toUpperCase()) || ISLAMIC_FINANCE_PATTERN.test(companyName);

// Whole-word match so e.g. "riba" doesn't flag "Tribal Foods".
const containsWord = (text, word) => new RegExp(`\\b${word}\\b`, 'i').test(text);

export const performBusinessScreening = (symbol, companyData) => {
  const companyName = (companyData.companyName || symbol).toLowerCase();
  const sector = (companyData.sector || '').toLowerCase();

  if (isIslamicFinancialInstitution(symbol, companyName)) {
    return {
      status: 'PASS',
      reason: 'Islamic financial institution (exempt from conventional-finance exclusion)'
    };
  }

  // Check for prohibited sectors
  for (const prohibited of PROHIBITED_SECTORS) {
    if (sector.includes(prohibited.toLowerCase())) {
      return {
        status: 'HARAM',
        reason: `Company operates in prohibited sector: ${prohibited}`
      };
    }
  }

  // Check for prohibited keywords in company name
  for (const keyword of PROHIBITED_KEYWORDS) {
    if (containsWord(companyName, keyword)) {
      return {
        status: 'HARAM',
        reason: `Company name contains prohibited keyword: ${keyword}`
      };
    }
  }

  return {
    status: 'PASS',
    reason: 'Business screening passed'
  };
};

export const performFinancialScreening = (companyData) => {
  const violations = [];
  let complianceScore = 100;

  // Debt-to-Equity Ratio Check
  const debtRatio = companyData.debtRatio || 0;
  if (debtRatio > KMI_30_CRITERIA.maxDebtRatio) {
    violations.push({
      criterion: 'Debt-to-Equity Ratio',
      limit: `< ${KMI_30_CRITERIA.maxDebtRatio * 100}%`,
      actual: `${(debtRatio * 100).toFixed(2)}%`,
      severity: 'high'
    });
    complianceScore -= 20;
  }

  // Interest Income Ratio Check
  const interestIncomeRatio = companyData.interestIncomeRatio || 0;
  if (interestIncomeRatio > KMI_30_CRITERIA.maxInterestIncomeRatio) {
    violations.push({
      criterion: 'Interest Income Ratio',
      limit: `< ${KMI_30_CRITERIA.maxInterestIncomeRatio * 100}%`,
      actual: `${(interestIncomeRatio * 100).toFixed(2)}%`,
      severity: 'high'
    });
    complianceScore -= 25;
  }

  // Cash Reserve Ratio Check
  const cashReserveRatio = companyData.cashReserveRatio || 0;
  if (cashReserveRatio < KMI_30_CRITERIA.minCashReserveRatio) {
    violations.push({
      criterion: 'Cash Reserve Ratio',
      limit: `> ${KMI_30_CRITERIA.minCashReserveRatio * 100}%`,
      actual: `${(cashReserveRatio * 100).toFixed(2)}%`,
      severity: 'medium'
    });
    complianceScore -= 15;
  }

  // Non-compliant Income Check
  const nonCompliantIncome = companyData.nonCompliantIncome || 0;
  if (nonCompliantIncome > KMI_30_CRITERIA.maxNonCompliantIncome) {
    violations.push({
      criterion: 'Non-Compliant Income',
      limit: `< ${KMI_30_CRITERIA.maxNonCompliantIncome * 100}%`,
      actual: `${(nonCompliantIncome * 100).toFixed(2)}%`,
      severity: 'medium'
    });
    complianceScore -= 15;
  }

  return {
    debtRatio,
    interestIncomeRatio,
    cashReserveRatio,
    nonCompliantIncome,
    violations,
    complianceScore: Math.max(0, complianceScore)
  };
};

export const calculateComplianceScore = (financialScreening) => {
  let score = 100;

  for (const violation of financialScreening.violations) {
    if (violation.severity === 'high') {
      score -= 20;
    } else if (violation.severity === 'medium') {
      score -= 10;
    } else {
      score -= 5;
    }
  }

  return Math.max(0, score);
};

export const calculatePurificationAmount = (companyData, financialScreening) => {
  let purificationPercentage = 0;

  // Calculate purification based on violations
  if (financialScreening.interestIncomeRatio > 0) {
    purificationPercentage = Math.min(
      financialScreening.interestIncomeRatio * 100,
      100
    );
  }

  if (financialScreening.nonCompliantIncome > 0) {
    purificationPercentage = Math.max(
      purificationPercentage,
      financialScreening.nonCompliantIncome * 100
    );
  }

  // Calculate purification amount based on dividend or income
  const annualDividend = companyData.annualDividend || 0;
  const purificationAmount = (annualDividend * purificationPercentage) / 100;

  return {
    amount: Math.round(purificationAmount * 100) / 100,
    percentage: Math.round(purificationPercentage * 100) / 100
  };
};

export const storeComplianceCheck = async (symbol, complianceData) => {
  try {
    const result = await pool.query(
      `INSERT INTO shariah_checks (
        symbol, company_name, status, compliance_score, debt_ratio, 
        interest_income_ratio, cash_reserve_ratio, purification_amount, 
        purification_percentage, sector, kmi_30_eligible, last_checked, 
        next_review_date, created_at, updated_at
      )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, CURRENT_TIMESTAMP, 
               CURRENT_TIMESTAMP + INTERVAL '7 days', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       ON CONFLICT (symbol) DO UPDATE SET
        company_name = EXCLUDED.company_name,
        status = EXCLUDED.status,
        compliance_score = EXCLUDED.compliance_score,
        debt_ratio = EXCLUDED.debt_ratio,
        interest_income_ratio = EXCLUDED.interest_income_ratio,
        cash_reserve_ratio = EXCLUDED.cash_reserve_ratio,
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
        complianceData.companyName,
        toDbStatus(complianceData.status),
        complianceData.complianceScore,
        complianceData.debtRatio || null,
        complianceData.interestIncomeRatio || null,
        complianceData.cashReserveRatio || null,
        complianceData.purificationAmount || 0,
        complianceData.purificationPercentage || 0,
        complianceData.sector,
        complianceData.kmi30Eligible || false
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
    const result = await pool.query(
      'SELECT * FROM shariah_checks WHERE symbol = $1',
      [symbol.toUpperCase()]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const check = result.rows[0];
    return {
      symbol: check.symbol,
      companyName: check.company_name,
      status: toAppStatus(check.status),
      complianceScore: check.compliance_score,
      debtRatio: check.debt_ratio,
      interestIncomeRatio: check.interest_income_ratio,
      cashReserveRatio: check.cash_reserve_ratio,
      purificationAmount: check.purification_amount,
      purificationPercentage: check.purification_percentage,
      sector: check.sector,
      kmi30Eligible: check.kmi_30_eligible,
      lastChecked: check.last_checked,
      nextReviewDate: check.next_review_date
    };
  } catch (error) {
    console.error('Error getting compliance status:', error);
    throw new Error(`Error getting compliance status: ${error.message}`, { cause: error });
  }
};
