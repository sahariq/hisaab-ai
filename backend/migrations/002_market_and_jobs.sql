-- Tables referenced by the market controller, chart service and background jobs
-- that were missing from the initial schema.

-- Company master data (sector lookup for market/sector endpoints)
CREATE TABLE IF NOT EXISTS companies (
  symbol VARCHAR(10) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  sector VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Daily closing values for KSE-100 / KMI-30 (benchmarks and day-over-day change)
CREATE TABLE IF NOT EXISTS index_history (
  id SERIAL PRIMARY KEY,
  index_name VARCHAR(20) NOT NULL,
  date DATE NOT NULL,
  value DECIMAL(15, 2) NOT NULL,
  UNIQUE (index_name, date)
);

-- Intraday price ticks (hourly historical endpoint)
CREATE TABLE IF NOT EXISTS price_history (
  id SERIAL PRIMARY KEY,
  symbol VARCHAR(10) NOT NULL,
  price DECIMAL(15, 2) NOT NULL,
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_price_history_symbol_ts ON price_history(symbol, timestamp);

-- Audit trail for cron jobs (compliance check, price update, purification reminder)
CREATE TABLE IF NOT EXISTS job_history (
  id SERIAL PRIMARY KEY,
  job_name VARCHAR(100) NOT NULL,
  status VARCHAR(20) NOT NULL,
  duration_ms INTEGER,
  metadata JSONB,
  executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_job_history_name_time ON job_history(job_name, executed_at DESC);
