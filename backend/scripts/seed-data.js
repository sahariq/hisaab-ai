#!/usr/bin/env node
// Seeds the database with realistic PSX test data.
// Usage: node scripts/seed-data.js [--clear]
import pkg from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config({ path: path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.env') });

const { Pool } = pkg;
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'hisaabai',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

const CLEAR = process.argv.includes('--clear');

const PSX_STOCKS = [
  { symbol: 'MARI', name: 'Mari Petroleum Company Limited', sector: 'Energy', status: 'HALAL', price: 342.50 },
  { symbol: 'ENGRO', name: 'Engro Corporation Limited', sector: 'Fertilizer', status: 'HALAL', price: 285.75 },
  { symbol: 'HBL', name: 'Habib Bank Limited', sector: 'Banking', status: 'HARAM', price: 156.20 },
  { symbol: 'LUCK', name: 'Lucky Cement Limited', sector: 'Cement', status: 'HALAL', price: 925.00 },
  { symbol: 'PSO', name: 'Pakistan State Oil Company', sector: 'Energy', status: 'HALAL', price: 198.40 },
  { symbol: 'MCB', name: 'MCB Bank Limited', sector: 'Banking', status: 'HARAM', price: 172.80 },
  { symbol: 'OGDC', name: 'Oil & Gas Development Company', sector: 'Energy', status: 'HALAL', price: 88.60 },
  { symbol: 'UBL', name: 'United Bank Limited', sector: 'Banking', status: 'HARAM', price: 196.00 },
  { symbol: 'BAHL', name: 'Bank Al-Habib Limited', sector: 'Banking', status: 'HARAM', price: 112.50 },
  { symbol: 'EFERT', name: 'Engro Fertilizers Limited', sector: 'Fertilizer', status: 'HALAL', price: 85.30 },
];

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (CLEAR) {
      console.log('[seed] Clearing existing seed data...');
      await client.query(`DELETE FROM users WHERE email = 'demo@hisaabai.com'`);
    }

    // ── Demo user ─────────────────────────────────────────────────────────────
    const passwordHash = await bcrypt.hash('Demo@1234', 12);
    const { rows: userRows } = await client.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, phone, country)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (email) DO UPDATE SET updated_at = NOW()
       RETURNING id`,
      ['demo@hisaabai.com', passwordHash, 'Ahmed', 'Khan', '+92-300-1234567', 'Pakistan']
    );
    const userId = userRows[0].id;
    console.log(`[seed] Demo user id=${userId}`);

    // ── Demo portfolio ────────────────────────────────────────────────────────
    const { rows: portRows } = await client.query(
      `INSERT INTO portfolios (user_id, name, description, total_invested)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT DO NOTHING
       RETURNING id`,
      [userId, 'Main Portfolio', 'My primary Shariah-compliant PSX portfolio', 500000]
    );

    if (portRows.length === 0) {
      console.log('[seed] Portfolio already exists — skipping holdings');
      await client.query('COMMIT');
      return;
    }

    const portfolioId = portRows[0].id;
    console.log(`[seed] Portfolio id=${portfolioId}`);

    // ── Holdings ──────────────────────────────────────────────────────────────
    for (const stock of PSX_STOCKS) {
      const shares = Math.floor(Math.random() * 200) + 50;
      const avgCost = stock.price * (0.85 + Math.random() * 0.2);

      await client.query(
        `INSERT INTO holdings
           (portfolio_id, symbol, company_name, sector, shares, avg_cost,
            current_price, shariah_status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT DO NOTHING`,
        [portfolioId, stock.symbol, stock.name, stock.sector,
          shares, avgCost.toFixed(2), stock.price, stock.status]
      );
    }
    console.log(`[seed] Inserted ${PSX_STOCKS.length} holdings`);

    // ── Market data ───────────────────────────────────────────────────────────
    for (const stock of PSX_STOCKS) {
      const change = (Math.random() * 10 - 5).toFixed(2);
      await client.query(
        `INSERT INTO market_data (symbol, price, change, change_percent, volume, timestamp)
         VALUES ($1, $2, $3, $4, $5, NOW())
         ON CONFLICT (symbol) DO UPDATE
           SET price = EXCLUDED.price,
               change = EXCLUDED.change,
               change_percent = EXCLUDED.change_percent,
               volume = EXCLUDED.volume,
               timestamp = NOW()`,
        [stock.symbol, stock.price, change,
          ((change / stock.price) * 100).toFixed(2),
          Math.floor(Math.random() * 5_000_000) + 100_000]
      ).catch(() => {}); // skip if market_data table not present
    }

    await client.query('COMMIT');
    console.log('[seed] Done');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('[seed] FAILED:', err.message);
  process.exit(1);
});
