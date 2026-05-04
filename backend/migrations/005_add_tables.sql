-- Migration: Add export_history, notification_preferences, market_data, price_history tables
-- Run with: psql -d hisaabai -f migrations/005_add_tables.sql

-- Export history table to track user exports
CREATE TABLE IF NOT EXISTS export_history (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    portfolio_id INTEGER REFERENCES portfolios(id) ON DELETE SET NULL,
    export_type VARCHAR(20) NOT NULL CHECK (export_type IN ('csv', 'pdf')),
    filename VARCHAR(255) NOT NULL,
    file_size INTEGER,
    status VARCHAR(20) DEFAULT 'completed',
    token VARCHAR(128),
    created_at TIMESTAMP DEFAULT NOW(),
    completed_at TIMESTAMP
);

-- Notification preferences for users
CREATE TABLE IF NOT EXISTS notification_preferences (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    email_enabled BOOLEAN DEFAULT TRUE,
    sms_enabled BOOLEAN DEFAULT FALSE,
    push_enabled BOOLEAN DEFAULT TRUE,
    shariah_alerts BOOLEAN DEFAULT TRUE,
    market_alerts BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Market data table for real-time and historical prices
CREATE TABLE IF NOT EXISTS market_data (
    id SERIAL PRIMARY KEY,
    symbol VARCHAR(16) NOT NULL,
    price NUMERIC(16,4) NOT NULL,
    volume BIGINT,
    timestamp TIMESTAMP DEFAULT NOW(),
    UNIQUE(symbol, timestamp)
);

-- Price history table for storing historical prices
CREATE TABLE IF NOT EXISTS price_history (
    id SERIAL PRIMARY KEY,
    symbol VARCHAR(16) NOT NULL,
    price NUMERIC(16,4) NOT NULL,
    timestamp TIMESTAMP DEFAULT NOW(),
    CONSTRAINT fk_symbol FOREIGN KEY(symbol) REFERENCES market_data(symbol) ON DELETE CASCADE
);