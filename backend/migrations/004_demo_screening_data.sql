-- Demo screening data so every seeded holding has ratios to screen against.
-- Ratios are illustrative (not live financial statements); status follows the app's own rules:
--   * conventional banks fail the business screen -> Haram
--   * others pass when debt < 33%, interest income < 5%, cash reserves > 33%
INSERT INTO shariah_checks
  (symbol, company_name, status, compliance_score, debt_ratio, interest_income_ratio,
   cash_reserve_ratio, sector, kmi_30_eligible, last_checked)
VALUES
  ('EFERT', 'Engro Fertilizers Limited',    'Halal', 96, 0.21, 0.02, 0.38, 'Fertilizer', true,  NOW()),
  ('PSO',   'Pakistan State Oil Company',   'Halal', 92, 0.29, 0.03, 0.35, 'Energy',     true,  NOW()),
  ('SYS',   'Systems Limited',              'Halal', 99, 0.05, 0.01, 0.52, 'Technology', true,  NOW()),
  ('HBL',   'Habib Bank Limited',           'Haram', 0,  NULL, NULL, NULL, 'Banking',    false, NOW()),
  ('MCB',   'MCB Bank Limited',             'Haram', 0,  NULL, NULL, NULL, 'Banking',    false, NOW()),
  ('UBL',   'United Bank Limited',          'Haram', 0,  NULL, NULL, NULL, 'Banking',    false, NOW()),
  ('BAHL',  'Bank Al-Habib Limited',        'Haram', 0,  NULL, NULL, NULL, 'Banking',    false, NOW()),
  ('MEBL',  'Meezan Bank Limited',          'Halal', 95, NULL, NULL, NULL, 'Banking',    true,  NOW())
ON CONFLICT (symbol) DO UPDATE SET
  company_name = EXCLUDED.company_name,
  status = EXCLUDED.status,
  compliance_score = EXCLUDED.compliance_score,
  debt_ratio = EXCLUDED.debt_ratio,
  interest_income_ratio = EXCLUDED.interest_income_ratio,
  cash_reserve_ratio = EXCLUDED.cash_reserve_ratio,
  sector = EXCLUDED.sector,
  kmi_30_eligible = EXCLUDED.kmi_30_eligible,
  last_checked = NOW();

-- Holdings copy the screening result at insert time; bring existing rows in line.
UPDATE holdings h
SET shariah_status = sc.status, compliance_score = sc.compliance_score
FROM shariah_checks sc
WHERE sc.symbol = h.symbol AND h.shariah_status IS DISTINCT FROM sc.status;
