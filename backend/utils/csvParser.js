import { parse } from 'csv-parse/sync';

export const parseCSV = (fileContent) => {
  try {
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      cast: (value, context) => {
        if (context.column === 'shares' || context.column === 'avgCost' || 
            context.column === 'currentPrice' || context.column === 'dividendYield') {
          return parseFloat(value);
        }
        if (context.column === 'symbol') {
          return value.toUpperCase();
        }
        return value;
      }
    });

    return records;
  } catch (error) {
    throw new Error(`CSV parsing error: ${error.message}`, { cause: error });
  }
};

export const validateCSVHeaders = (headers) => {
  const requiredHeaders = ['symbol', 'shares', 'avgCost'];
  const optionalHeaders = ['companyName', 'sector', 'currentPrice', 'dividendYield'];
  const allValidHeaders = [...requiredHeaders, ...optionalHeaders];

  const missingRequired = requiredHeaders.filter(h => !headers.includes(h));
  const invalidHeaders = headers.filter(h => !allValidHeaders.includes(h));

  if (missingRequired.length > 0) {
    throw new Error(`Missing required columns: ${missingRequired.join(', ')}`);
  }

  if (invalidHeaders.length > 0) {
    throw new Error(`Invalid columns: ${invalidHeaders.join(', ')}`);
  }

  return true;
};

export const formatCSVError = (records, errors) => {
  return records.map((record, index) => {
    const recordErrors = errors.filter(e => e.rowIndex === index);
    return {
      rowIndex: index + 2, // +2 because of header row and 1-based indexing
      symbol: record.symbol,
      errors: recordErrors.map(e => e.message)
    };
  }).filter(r => r.errors.length > 0);
};
