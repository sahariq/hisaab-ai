-- HisaabAI PostgreSQL Database Schema
-- Comprehensive schema for Islamic investment portfolio management

-- ============================================================================
-- USERS TABLE
-- ============================================================================
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  country VARCHAR(100),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login TIMESTAMP
);

-- Indexes for users table
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_is_active ON users(is_active);
CREATE INDEX idx_users_created_at ON users(created_at);

-- ============================================================================
-- PORTFOLIOS TABLE
-- ============================================================================
CREATE TABLE portfolios (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  total_value DECIMAL(15, 2) DEFAULT 0,
  total_invested DECIMAL(15, 2) DEFAULT 0,
  halal_ratio DECIMAL(5, 2) DEFAULT 0,
  total_gain DECIMAL(15, 2) DEFAULT 0,
  gain_percentage DECIMAL(5, 2) DEFAULT 0,
  is_deleted BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for portfolios table
CREATE INDEX idx_portfolios_user_id ON portfolios(user_id);
CREATE INDEX idx_portfolios_is_deleted ON portfolios(is_deleted);
CREATE INDEX idx_portfolios_created_at ON portfolios(created_at);
CREATE INDEX idx_portfolios_user_active ON portfolios(user_id, is_deleted);

-- ============================================================================
-- HOLDINGS TABLE
-- ============================================================================
CREATE TABLE holdings (
  id SERIAL PRIMARY KEY,
  portfolio_id INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  symbol VARCHAR(10) NOT NULL,
  company_name VARCHAR(255),
  sector VARCHAR(100),
  shares DECIMAL(15, 4) NOT NULL,
  avg_cost DECIMAL(15, 2) NOT NULL,
  current_price DECIMAL(15, 2) NOT NULL,
  invested_amount DECIMAL(15, 2) NOT NULL,
  current_value DECIMAL(15, 2) NOT NULL,
  gain_loss DECIMAL(15, 2) DEFAULT 0,
  gain_loss_percentage DECIMAL(5, 2) DEFAULT 0,
  shariah_status VARCHAR(20) NOT NULL DEFAULT 'Halal',
  compliance_score DECIMAL(5, 2) DEFAULT 100,
  dividend_yield DECIMAL(5, 2) DEFAULT 0,
  is_deleted BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for holdings table
CREATE INDEX idx_holdings_portfolio_id ON holdings(portfolio_id);
CREATE INDEX idx_holdings_symbol ON holdings(symbol);
CREATE INDEX idx_holdings_shariah_status ON holdings(shariah_status);
CREATE INDEX idx_holdings_is_deleted ON holdings(is_deleted);
CREATE INDEX idx_holdings_portfolio_active ON holdings(portfolio_id, is_deleted);

-- ============================================================================
-- TRANSACTIONS TABLE
-- ============================================================================
CREATE TABLE transactions (
  id SERIAL PRIMARY KEY,
  portfolio_id INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  holding_id INTEGER REFERENCES holdings(id) ON DELETE SET NULL,
  symbol VARCHAR(10) NOT NULL,
  action VARCHAR(10) NOT NULL CHECK (action IN ('BUY', 'SELL')),
  quantity DECIMAL(15, 4) NOT NULL,
  price DECIMAL(15, 2) NOT NULL,
  total_amount DECIMAL(15, 2) NOT NULL,
  transaction_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for transactions table
CREATE INDEX idx_transactions_portfolio_id ON transactions(portfolio_id);
CREATE INDEX idx_transactions_holding_id ON transactions(holding_id);
CREATE INDEX idx_transactions_symbol ON transactions(symbol);
CREATE INDEX idx_transactions_action ON transactions(action);
CREATE INDEX idx_transactions_date ON transactions(transaction_date);
CREATE INDEX idx_transactions_portfolio_date ON transactions(portfolio_id, transaction_date);

-- ============================================================================
-- SHARIAH_CHECKS TABLE
-- ============================================================================
CREATE TABLE shariah_checks (
  id SERIAL PRIMARY KEY,
  symbol VARCHAR(10) UNIQUE NOT NULL,
  company_name VARCHAR(255) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Halal' CHECK (status IN ('Halal', 'Doubtful', 'Haram')),
  compliance_score DECIMAL(5, 2) DEFAULT 100,
  debt_ratio DECIMAL(5, 2),
  interest_income_ratio DECIMAL(5, 2),
  cash_reserve_ratio DECIMAL(5, 2),
  purification_amount DECIMAL(15, 2) DEFAULT 0,
  purification_percentage DECIMAL(5, 2) DEFAULT 0,
  sector VARCHAR(100),
  kmi_30_eligible BOOLEAN DEFAULT false,
  last_checked TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  next_review_date DATE,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for shariah_checks table
CREATE INDEX idx_shariah_checks_symbol ON shariah_checks(symbol);
CREATE INDEX idx_shariah_checks_status ON shariah_checks(status);
CREATE INDEX idx_shariah_checks_kmi_30 ON shariah_checks(kmi_30_eligible);
CREATE INDEX idx_shariah_checks_last_checked ON shariah_checks(last_checked);

-- ============================================================================
-- PURIFICATION_RECORDS TABLE
-- ============================================================================
CREATE TABLE purification_records (
  id SERIAL PRIMARY KEY,
  portfolio_id INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  holding_id INTEGER REFERENCES holdings(id) ON DELETE SET NULL,
  symbol VARCHAR(10) NOT NULL,
  impure_income DECIMAL(15, 2) NOT NULL,
  purification_amount DECIMAL(15, 2) NOT NULL,
  reason VARCHAR(255),
  charity_name VARCHAR(255),
  donation_date DATE,
  receipt_url VARCHAR(500),
  status VARCHAR(20) DEFAULT 'Pending' CHECK (status IN ('Pending', 'Completed', 'Verified')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for purification_records table
CREATE INDEX idx_purification_portfolio_id ON purification_records(portfolio_id);
CREATE INDEX idx_purification_holding_id ON purification_records(holding_id);
CREATE INDEX idx_purification_symbol ON purification_records(symbol);
CREATE INDEX idx_purification_status ON purification_records(status);
CREATE INDEX idx_purification_donation_date ON purification_records(donation_date);

-- ============================================================================
-- MARKET_DATA TABLE (for caching stock prices)
-- ============================================================================
CREATE TABLE market_data (
  id SERIAL PRIMARY KEY,
  symbol VARCHAR(10) NOT NULL,
  price DECIMAL(15, 2) NOT NULL,
  change_percentage DECIMAL(5, 2),
  volume BIGINT,
  market_cap DECIMAL(20, 2),
  pe_ratio DECIMAL(10, 2),
  dividend_yield DECIMAL(5, 2),
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(symbol, last_updated)
);

-- Indexes for market_data table
CREATE INDEX idx_market_data_symbol ON market_data(symbol);
CREATE INDEX idx_market_data_last_updated ON market_data(last_updated);
CREATE INDEX idx_market_data_symbol_updated ON market_data(symbol, last_updated DESC);

-- ============================================================================
-- PORTFOLIO_HISTORY TABLE (for tracking portfolio value over time)
-- ============================================================================
CREATE TABLE portfolio_history (
  id SERIAL PRIMARY KEY,
  portfolio_id INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  total_value DECIMAL(15, 2) NOT NULL,
  total_invested DECIMAL(15, 2) NOT NULL,
  total_gain DECIMAL(15, 2) NOT NULL,
  gain_percentage DECIMAL(5, 2) NOT NULL,
  halal_ratio DECIMAL(5, 2) NOT NULL,
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for portfolio_history table
CREATE INDEX idx_portfolio_history_portfolio_id ON portfolio_history(portfolio_id);
CREATE INDEX idx_portfolio_history_recorded_at ON portfolio_history(recorded_at);
CREATE INDEX idx_portfolio_history_portfolio_date ON portfolio_history(portfolio_id, recorded_at DESC);

-- ============================================================================
-- WATCHLIST TABLE
-- ============================================================================
CREATE TABLE watchlist (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  symbol VARCHAR(10) NOT NULL,
  company_name VARCHAR(255),
  target_price DECIMAL(15, 2),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, symbol)
);

-- Indexes for watchlist table
CREATE INDEX idx_watchlist_user_id ON watchlist(user_id);
CREATE INDEX idx_watchlist_symbol ON watchlist(symbol);

-- ============================================================================
-- ALERTS TABLE
-- ============================================================================
CREATE TABLE alerts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  portfolio_id INTEGER REFERENCES portfolios(id) ON DELETE CASCADE,
  alert_type VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for alerts table
CREATE INDEX idx_alerts_user_id ON alerts(user_id);
CREATE INDEX idx_alerts_portfolio_id ON alerts(portfolio_id);
CREATE INDEX idx_alerts_is_read ON alerts(is_read);
CREATE INDEX idx_alerts_created_at ON alerts(created_at);
CREATE INDEX idx_alerts_user_unread ON alerts(user_id, is_read);

-- ============================================================================
-- AUDIT_LOG TABLE
-- ============================================================================
CREATE TABLE audit_log (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id INTEGER,
  action VARCHAR(50) NOT NULL,
  old_values JSONB,
  new_values JSONB,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for audit_log table
CREATE INDEX idx_audit_log_user_id ON audit_log(user_id);
CREATE INDEX idx_audit_log_entity ON audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_log_created_at ON audit_log(created_at);

-- ============================================================================
-- AI_CONVERSATIONS TABLE (for storing chat sessions)
-- ============================================================================
CREATE TABLE ai_conversations (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255),
  context_type VARCHAR(50),
  context_data JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for ai_conversations table
CREATE INDEX idx_ai_conversations_user_id ON ai_conversations(user_id);
CREATE INDEX idx_ai_conversations_created_at ON ai_conversations(created_at);
CREATE INDEX idx_ai_conversations_user_recent ON ai_conversations(user_id, created_at DESC);

-- ============================================================================
-- AI_MESSAGES TABLE (for storing conversation history)
-- ============================================================================
CREATE TABLE ai_messages (
  id SERIAL PRIMARY KEY,
  conversation_id INTEGER NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant')),
  message TEXT NOT NULL,
  context JSONB,
  response_type VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for ai_messages table
CREATE INDEX idx_ai_messages_conversation_id ON ai_messages(conversation_id);
CREATE INDEX idx_ai_messages_user_id ON ai_messages(user_id);
CREATE INDEX idx_ai_messages_created_at ON ai_messages(created_at);
CREATE INDEX idx_ai_messages_conversation_order ON ai_messages(conversation_id, created_at);

-- ============================================================================
-- RATE_LIMITS TABLE (for tracking API usage)
-- ============================================================================
CREATE TABLE rate_limits (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint VARCHAR(100) NOT NULL,
  request_count INTEGER DEFAULT 1,
  window_start TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  window_end TIMESTAMP DEFAULT CURRENT_TIMESTAMP + INTERVAL '1 minute',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for rate_limits table
CREATE INDEX idx_rate_limits_user_endpoint ON rate_limits(user_id, endpoint);
CREATE INDEX idx_rate_limits_window_end ON rate_limits(window_end);
CREATE INDEX idx_rate_limits_user_endpoint_window ON rate_limits(user_id, endpoint, window_end);

-- ============================================================================
-- VIEWS FOR COMMON QUERIES
-- ============================================================================

-- Portfolio Summary View
CREATE VIEW portfolio_summary AS
SELECT 
  p.id,
  p.user_id,
  p.name,
  p.total_value,
  p.total_invested,
  p.halal_ratio,
  p.total_gain,
  p.gain_percentage,
  COUNT(DISTINCT h.id) as holding_count,
  COUNT(DISTINCT CASE WHEN h.shariah_status = 'Halal' THEN h.id END) as halal_count,
  COUNT(DISTINCT CASE WHEN h.shariah_status = 'Doubtful' THEN h.id END) as doubtful_count,
  p.created_at,
  p.updated_at
FROM portfolios p
LEFT JOIN holdings h ON p.id = h.portfolio_id AND h.is_deleted = false
WHERE p.is_deleted = false
GROUP BY p.id, p.user_id, p.name, p.total_value, p.total_invested, p.halal_ratio, 
         p.total_gain, p.gain_percentage, p.created_at, p.updated_at;

-- Holdings Performance View
CREATE VIEW holdings_performance AS
SELECT 
  h.id,
  h.portfolio_id,
  h.symbol,
  h.company_name,
  h.sector,
  h.shares,
  h.avg_cost,
  h.current_price,
  h.invested_amount,
  h.current_value,
  h.gain_loss,
  h.gain_loss_percentage,
  h.shariah_status,
  h.compliance_score,
  h.dividend_yield,
  RANK() OVER (PARTITION BY h.portfolio_id ORDER BY h.current_value DESC) as rank_by_value,
  RANK() OVER (PARTITION BY h.portfolio_id ORDER BY h.gain_loss_percentage DESC) as rank_by_gain
FROM holdings h
WHERE h.is_deleted = false;

-- User Portfolio Statistics View
CREATE VIEW user_portfolio_stats AS
SELECT 
  u.id as user_id,
  u.email,
  u.first_name,
  u.last_name,
  COUNT(DISTINCT p.id) as portfolio_count,
  SUM(p.total_value) as total_portfolio_value,
  SUM(p.total_invested) as total_invested,
  SUM(p.total_gain) as total_gain,
  AVG(p.halal_ratio) as avg_halal_ratio,
  COUNT(DISTINCT h.id) as total_holdings,
  u.created_at
FROM users u
LEFT JOIN portfolios p ON u.id = p.user_id AND p.is_deleted = false
LEFT JOIN holdings h ON p.id = h.portfolio_id AND h.is_deleted = false
WHERE u.is_active = true
GROUP BY u.id, u.email, u.first_name, u.last_name, u.created_at;

-- ============================================================================
-- FUNCTIONS FOR AUTOMATIC CALCULATIONS
-- ============================================================================

-- Function to update portfolio totals
CREATE OR REPLACE FUNCTION update_portfolio_totals()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE portfolios
  SET 
    total_value = COALESCE((
      SELECT SUM(current_value) 
      FROM holdings 
      WHERE portfolio_id = NEW.portfolio_id AND is_deleted = false
    ), 0),
    total_invested = COALESCE((
      SELECT SUM(invested_amount) 
      FROM holdings 
      WHERE portfolio_id = NEW.portfolio_id AND is_deleted = false
    ), 0),
    halal_ratio = COALESCE((
      SELECT (SUM(CASE WHEN shariah_status = 'Halal' THEN current_value ELSE 0 END) / 
              NULLIF(SUM(current_value), 0) * 100)
      FROM holdings 
      WHERE portfolio_id = NEW.portfolio_id AND is_deleted = false
    ), 0),
    total_gain = COALESCE((
      SELECT SUM(gain_loss) 
      FROM holdings 
      WHERE portfolio_id = NEW.portfolio_id AND is_deleted = false
    ), 0),
    gain_percentage = COALESCE((
      SELECT (SUM(gain_loss) / NULLIF(SUM(invested_amount), 0) * 100)
      FROM holdings 
      WHERE portfolio_id = NEW.portfolio_id AND is_deleted = false
    ), 0),
    updated_at = CURRENT_TIMESTAMP
  WHERE id = NEW.portfolio_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update portfolio totals when holdings change
CREATE TRIGGER trigger_update_portfolio_totals
AFTER INSERT OR UPDATE OR DELETE ON holdings
FOR EACH ROW
EXECUTE FUNCTION update_portfolio_totals();

-- Function to record portfolio history
CREATE OR REPLACE FUNCTION record_portfolio_history()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO portfolio_history (
    portfolio_id, 
    total_value, 
    total_invested, 
    total_gain, 
    gain_percentage, 
    halal_ratio
  )
  VALUES (
    NEW.id,
    NEW.total_value,
    NEW.total_invested,
    NEW.total_gain,
    NEW.gain_percentage,
    NEW.halal_ratio
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to record portfolio history
CREATE TRIGGER trigger_record_portfolio_history
AFTER UPDATE ON portfolios
FOR EACH ROW
WHEN (OLD.total_value IS DISTINCT FROM NEW.total_value)
EXECUTE FUNCTION record_portfolio_history();

-- ============================================================================
-- SAMPLE DATA (Optional - for testing)
-- ============================================================================

-- Insert sample Shariah checks data
INSERT INTO shariah_checks (symbol, company_name, status, compliance_score, debt_ratio, interest_income_ratio, sector, kmi_30_eligible)
VALUES 
  ('MARI', 'Mari Petroleum', 'Halal', 100, 0.15, 0, 'Energy', true),
  ('ENGRO', 'Engro Corporation', 'Halal', 98, 0.22, 2, 'Fertilizer', true),
  ('LUCK', 'Lucky Cement', 'Halal', 100, 0.18, 0, 'Cement', true),
  ('OGDC', 'Oil & Gas Dev Co', 'Halal', 99, 0.12, 0, 'Energy', true),
  ('FFC', 'Fauji Fertilizer', 'Halal', 97, 0.25, 1, 'Fertilizer', true),
  ('HBL', 'Habib Bank', 'Doubtful', 22, 0.05, 78, 'Banking', false),
  ('MCB', 'MCB Bank', 'Doubtful', 25, 0.08, 75, 'Banking', false),
  ('PPL', 'Pakistan Petroleum', 'Halal', 100, 0.10, 0, 'Energy', true)
ON CONFLICT (symbol) DO NOTHING;

-- ============================================================================
-- PERFORMANCE OPTIMIZATION NOTES
-- ============================================================================
/*
1. Indexes are created on:
   - Foreign keys (user_id, portfolio_id, holding_id)
   - Frequently filtered columns (is_deleted, status, shariah_status)
   - Date columns for range queries
   - Composite indexes for common query patterns

2. Triggers automatically:
   - Update portfolio totals when holdings change
   - Record portfolio history for tracking changes over time

3. Views provide:
   - Pre-calculated summaries for faster queries
   - Ranking and aggregation for performance analysis

4. Soft deletes (is_deleted flag) allow:
   - Data recovery
   - Historical tracking
   - Audit trails

5. JSONB columns in audit_log allow:
   - Flexible storage of old/new values
   - Full-text search capabilities
   - Efficient querying with GIN indexes
*/


-- ============================================================================
-- NOTIFICATIONS TABLE
-- ============================================================================
CREATE TABLE notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  notification_type VARCHAR(50) NOT NULL CHECK (notification_type IN ('shariah_alert', 'purification_alert', 'portfolio_update', 'market_alert')),
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB,
  is_read BOOLEAN DEFAULT false,
  is_sent BOOLEAN DEFAULT false,
  sent_via VARCHAR(50) CHECK (sent_via IN ('email', 'push', 'sms')),
  sent_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for notifications table
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_type ON notifications(notification_type);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_is_sent ON notifications(is_sent);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read);

-- ============================================================================
-- USER_NOTIFICATION_SETTINGS TABLE
-- ============================================================================
CREATE TABLE user_notification_settings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email_notifications BOOLEAN DEFAULT true,
  push_notifications BOOLEAN DEFAULT false,
  sms_notifications BOOLEAN DEFAULT false,
  shariah_alerts BOOLEAN DEFAULT true,
  purification_alerts BOOLEAN DEFAULT true,
  portfolio_updates BOOLEAN DEFAULT true,
  market_alerts BOOLEAN DEFAULT false,
  daily_summary BOOLEAN DEFAULT false,
  weekly_report BOOLEAN DEFAULT false,
  unsubscribe_token VARCHAR(255) UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id)
);

-- Indexes for user_notification_settings table
CREATE INDEX idx_user_notification_settings_user_id ON user_notification_settings(user_id);
CREATE INDEX idx_user_notification_settings_unsubscribe_token ON user_notification_settings(unsubscribe_token);


-- ============================================================================
-- AI_TOKEN_USAGE TABLE
-- ============================================================================
CREATE TABLE ai_token_usage (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  conversation_id INTEGER REFERENCES ai_conversations(id) ON DELETE SET NULL,
  prompt_tokens INTEGER NOT NULL,
  completion_tokens INTEGER NOT NULL,
  total_tokens INTEGER NOT NULL,
  estimated_cost DECIMAL(10, 6) NOT NULL,
  model VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for ai_token_usage table
CREATE INDEX idx_ai_token_usage_user_id ON ai_token_usage(user_id);
CREATE INDEX idx_ai_token_usage_conversation_id ON ai_token_usage(conversation_id);
CREATE INDEX idx_ai_token_usage_created_at ON ai_token_usage(created_at);
CREATE INDEX idx_ai_token_usage_user_date ON ai_token_usage(user_id, created_at DESC);

-- Purification history table
CREATE TABLE IF NOT EXISTS purification_history (
    id SERIAL PRIMARY KEY,
    portfolio_id INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    year INTEGER NOT NULL,
    total_purification_amount DECIMAL(15,2) NOT NULL,
    breakdown_data JSONB NOT NULL,
    charity_name VARCHAR(255) NOT NULL,
    receipt_number VARCHAR(255) NOT NULL,
    notes TEXT,
    purified_at TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_purification_history_user_id ON purification_history(user_id);
CREATE INDEX idx_purification_history_portfolio_id ON purification_history(portfolio_id);
CREATE INDEX idx_purification_history_year ON purification_history(year);

-- Purification reminders tracking
CREATE TABLE IF NOT EXISTS purification_reminders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    quarter INTEGER NOT NULL,
    year INTEGER NOT NULL,
    amount_due DECIMAL(15,2) NOT NULL,
    reminder_sent_at TIMESTAMP DEFAULT NOW(),
    status VARCHAR(50) DEFAULT 'sent'
);

-- Dividends tracking table
CREATE TABLE IF NOT EXISTS dividends (
    id SERIAL PRIMARY KEY,
    holding_id INTEGER NOT NULL REFERENCES holdings(id) ON DELETE CASCADE,
    dividend_amount DECIMAL(15,2) NOT NULL,
    payment_date DATE NOT NULL,
    ex_date DATE,
    record_date DATE,
    is_purified BOOLEAN DEFAULT false,
    purified_amount DECIMAL(15,2),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Shariah details for stocks (interest ratio, etc.)
CREATE TABLE IF NOT EXISTS shariah_details (
    id SERIAL PRIMARY KEY,
    symbol VARCHAR(10) NOT NULL UNIQUE,
    company_name VARCHAR(255),
    interest_ratio DECIMAL(5,4),
    debt_ratio DECIMAL(5,4),
    non_compliant_income_ratio DECIMAL(5,4),
    last_updated TIMESTAMP DEFAULT NOW()
);