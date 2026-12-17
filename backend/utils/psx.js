import pool from '../config/database.js';

// PSX symbols database - in production, this would be fetched from an external API
// Fallback list of actively traded PSX tickers, used when a symbol isn't in shariah_checks yet.
const PSX_SYMBOLS = [
  // Energy / oil & gas
  'OGDC', 'PPL', 'MARI', 'POL', 'PSO', 'SNGP', 'SSGC', 'ATRL', 'NRL', 'HUBC', 'KAPCO',
  // Fertilizer & chemicals
  'ENGRO', 'EFERT', 'FFC', 'FATIMA', 'EPCL', 'LOTCHEM',
  // Cement
  'LUCK', 'DGKC', 'MLCF', 'FCCL', 'CHCC', 'KOHC', 'PIOC', 'CHERAT',
  // Banking (mostly non-compliant; listed so they can be screened)
  'HBL', 'UBL', 'MCB', 'BAHL', 'BAFL', 'NBP', 'ABL', 'MEBL', 'BIPL', 'FABL',
  // Tech & telecom
  'SYS', 'TRG', 'NETSOL', 'AVN', 'PTC',
  // Consumer, pharma, autos, textiles
  'NESTLE', 'COLG', 'UNITY', 'SEARL', 'GLAXO', 'AGP', 'INDU', 'HCAR', 'PSMC', 'MTL', 'NML', 'ILP', 'PKGS',
];

export const validateSymbolExists = async (symbol) => {
  try {
    // First check in shariah_checks table
    const result = await pool.query(
      'SELECT symbol FROM shariah_checks WHERE symbol = $1',
      [symbol.toUpperCase()]
    );

    if (result.rows.length > 0) {
      return true;
    }

    // Then check in PSX symbols list
    if (PSX_SYMBOLS.includes(symbol.toUpperCase())) {
      return true;
    }

    return false;
  } catch (error) {
    console.error('Error validating symbol:', error);
    throw new Error('Error validating symbol', { cause: error });
  }
};

export const getSymbolInfo = async (symbol) => {
  try {
    const result = await pool.query(
      `SELECT symbol, company_name, status, compliance_score, sector, 
              dividend_yield, kmi_30_eligible
       FROM shariah_checks
       WHERE symbol = $1`,
      [symbol.toUpperCase()]
    );

    if (result.rows.length > 0) {
      const row = result.rows[0];
      return {
        symbol: row.symbol,
        companyName: row.company_name,
        shariahStatus: row.status,
        complianceScore: row.compliance_score,
        sector: row.sector,
        dividendYield: row.dividend_yield,
        kmi30Eligible: row.kmi_30_eligible
      };
    }

    return null;
  } catch (error) {
    console.error('Error getting symbol info:', error);
    throw new Error('Error fetching symbol information', { cause: error });
  }
};

export const getAllSymbols = async () => {
  try {
    const result = await pool.query(
      `SELECT symbol, company_name, status, sector, kmi_30_eligible
       FROM shariah_checks
       ORDER BY symbol ASC`
    );

    return result.rows.map(row => ({
      symbol: row.symbol,
      companyName: row.company_name,
      status: row.status,
      sector: row.sector,
      kmi30Eligible: row.kmi_30_eligible
    }));
  } catch (error) {
    console.error('Error getting all symbols:', error);
    throw new Error('Error fetching symbols', { cause: error });
  }
};
