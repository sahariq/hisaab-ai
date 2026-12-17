-- Columns read by the symbol lookup (utils/psx.js) and the compliance check endpoint.
ALTER TABLE shariah_checks ADD COLUMN IF NOT EXISTS dividend_yield DECIMAL(5, 2) DEFAULT 0;
ALTER TABLE shariah_checks ADD COLUMN IF NOT EXISTS annual_dividend DECIMAL(15, 2) DEFAULT 0;
