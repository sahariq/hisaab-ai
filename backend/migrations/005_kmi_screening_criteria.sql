-- Align shariah_checks with the six PSX KMI screens (see utils/shariahEngine.js).
--   debt_ratio                     interest-bearing debt / total assets      (< 37%)
--   noncompliant_investments_ratio non-compliant investments / total assets  (< 33%)
--   noncompliant_income_ratio      non-compliant income / total revenue      (< 5%)
--   illiquid_assets_ratio          illiquid assets / total assets            (>= 25%)
--   net_liquid_assets_per_share    compared against market price             (price >= NLA/share)
ALTER TABLE shariah_checks RENAME COLUMN interest_income_ratio TO noncompliant_income_ratio;
ALTER TABLE shariah_checks DROP COLUMN IF EXISTS cash_reserve_ratio;  -- not a KMI criterion
ALTER TABLE shariah_checks ADD COLUMN IF NOT EXISTS noncompliant_investments_ratio DECIMAL(6, 4);
ALTER TABLE shariah_checks ADD COLUMN IF NOT EXISTS illiquid_assets_ratio DECIMAL(6, 4);
ALTER TABLE shariah_checks ADD COLUMN IF NOT EXISTS net_liquid_assets_per_share DECIMAL(15, 2);
ALTER TABLE shariah_checks ALTER COLUMN debt_ratio TYPE DECIMAL(6, 4);
ALTER TABLE shariah_checks ALTER COLUMN noncompliant_income_ratio TYPE DECIMAL(6, 4);

COMMENT ON COLUMN shariah_checks.debt_ratio IS 'Interest-bearing debt / total assets (KMI: < 0.37)';
COMMENT ON COLUMN shariah_checks.noncompliant_income_ratio IS 'Non-compliant income / total revenue (KMI: < 0.05)';
COMMENT ON COLUMN shariah_checks.noncompliant_investments_ratio IS 'Non-compliant investments / total assets (KMI: < 0.33)';
COMMENT ON COLUMN shariah_checks.illiquid_assets_ratio IS 'Illiquid assets / total assets (KMI: >= 0.25)';
COMMENT ON COLUMN shariah_checks.net_liquid_assets_per_share IS 'Net liquid assets per share; market price must be >= this';
