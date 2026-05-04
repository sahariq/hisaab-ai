import pool from '../config/database.js';

// PSX symbols database - in production, this would be fetched from an external API
const PSX_SYMBOLS = [
  'MARI', 'ENGRO', 'LUCK', 'OGDC', 'FFC', 'HBL', 'MCB', 'PPL',
  'DGKC', 'CHCC', 'HUBC', 'PKGS', 'SNGP', 'ATRL', 'BAHL', 'BAFL',
  'BATA', 'BIPL', 'BNPL', 'BRPL', 'BWPL', 'CCOL', 'CEVT', 'CGCL',
  'CHPL', 'COLG', 'CRBL', 'CTBL', 'DAWH', 'DCCI', 'DCPL', 'DEYS',
  'DGNL', 'DKPL', 'DPLC', 'DSIL', 'DSLC', 'DSTM', 'DTEL', 'DWSB',
  'EPCL', 'EPPL', 'FAPL', 'FCCL', 'FCTL', 'FECL', 'FFLC', 'FFPL',
  'FGPL', 'FHPL', 'FIPL', 'FKPL', 'FLPL', 'FMCL', 'FMPL', 'FNPL',
  'FPPL', 'FRPL', 'FSPL', 'FTPL', 'FVPL', 'FWPL', 'FXPL', 'FYPL',
  'FZPL', 'GAPL', 'GBPL', 'GCPL', 'GDPL', 'GEPL', 'GFPL', 'GGPL',
  'GHPL', 'GIPL', 'GJPL', 'GKPL', 'GLPL', 'GMPL', 'GNPL', 'GOPL'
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
    throw new Error('Error validating symbol');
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
    throw new Error('Error fetching symbol information');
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
    throw new Error('Error fetching symbols');
  }
};
