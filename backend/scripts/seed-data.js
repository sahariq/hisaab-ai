#!/usr/bin/env node
// Seeds the database with realistic PSX test data.
// Usage: node scripts/seed-data.js [--clear]
import pkg from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { PSX_DEMO_STOCKS } from '../data/psxDemoData.js';
import { screenCompany, storeComplianceCheck, calculatePurificationAmount } from '../utils/shariahEngine.js';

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

const PSX_STOCKS = PSX_DEMO_STOCKS.filter((s) => s.seed);

const titleCase = (s) => s.charAt(0) + s.slice(1).toLowerCase(); // HALAL -> Halal

// Deterministic pseudo-random so every seed produces the same demo data.
let rngState = 42;
const rand = () => {
  rngState = (rngState * 1103515245 + 12345) % 2 ** 31;
  return rngState / 2 ** 31;
};

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (CLEAR) {
      console.log('[seed] Clearing existing seed data...');
      await client.query(`DELETE FROM users WHERE email = 'demo@hisaabai.com'`);
      await client.query('DELETE FROM index_history');
    }

    // ── Reference data: companies + index history ─────────────────────────────
    for (const s of PSX_DEMO_STOCKS) {
      await client.query(
        `INSERT INTO companies (symbol, name, sector) VALUES ($1, $2, $3)
         ON CONFLICT (symbol) DO UPDATE SET name = EXCLUDED.name, sector = EXCLUDED.sector`,
        [s.symbol, s.name, s.sector]
      );
    }

    // ── Shariah screening: status comes from the KMI rules engine, not from hand-entered data ──
    const statusBySymbol = {};
    for (const s of PSX_DEMO_STOCKS) {
      const input = { companyName: s.name, sector: s.sector, marketPrice: s.price, ...(s.screening || {}) };
      const result = screenCompany(s.symbol, input);
      statusBySymbol[s.symbol] = result.status;
      const purification = calculatePurificationAmount(input);
      await storeComplianceCheck(s.symbol, {
        ...input,
        status: result.status,
        complianceScore: result.complianceScore,
        purificationAmount: purification.amount,
        purificationPercentage: purification.percentage,
        kmi30Eligible: result.status === 'HALAL',
      }, client);
    }
    const counts = Object.values(statusBySymbol).reduce((a, st) => ({ ...a, [st]: (a[st] || 0) + 1 }), {});
    console.log('[seed] Screened demo stocks:', counts);

    // Existing holdings copy the status at insert time; re-sync them with the new screening.
    await client.query(
      `UPDATE holdings h SET shariah_status = sc.status, compliance_score = sc.compliance_score
       FROM shariah_checks sc WHERE sc.symbol = h.symbol AND h.shariah_status IS DISTINCT FROM sc.status`
    );

    // Walk backwards from yesterday's close so history lines up with the live demo feed
    // (utils/marketDataService.js: KSE-100 78,452.50 -125.50, KMI-30 121,340.75 -210.25).
    for (const [indexName, lastClose] of [['KSE-100', 78327.0], ['KMI-30', 121130.5]]) {
      let value = lastClose;
      for (let daysAgo = 1; daysAgo <= 365; daysAgo++) {
        if (daysAgo > 1) value /= 1 + (rand() - 0.47) * 0.02; // gentle upward drift over the year
        await client.query(
          `INSERT INTO index_history (index_name, date, value)
           VALUES ($1, CURRENT_DATE - $2::int, $3)
           ON CONFLICT (index_name, date) DO NOTHING`,
          [indexName, daysAgo, value.toFixed(2)]
        );
      }
    }
    // Daily closing prices for every listed stock (one row per day in market_data), walked
    // backwards from yesterday's close so charts and sparklines have a real series to draw.
    const HISTORY_DAYS = 120;
    for (const s of PSX_DEMO_STOCKS) {
      const days = [];
      const prices = [];
      const changes = [];
      let close = s.price - s.change; // yesterday's close
      for (let daysAgo = 1; daysAgo <= HISTORY_DAYS; daysAgo++) {
        const prevClose = close / (1 + (rand() - 0.48) * 0.03);
        days.push(daysAgo);
        prices.push(close.toFixed(2));
        changes.push((((close - prevClose) / prevClose) * 100).toFixed(2));
        close = prevClose;
      }
      await client.query(
        `INSERT INTO market_data (symbol, price, change_percentage, volume, last_updated)
         SELECT $1, p, c, $2, (CURRENT_DATE - d) + TIME '10:30'
         FROM unnest($3::int[], $4::numeric[], $5::numeric[]) AS t(d, p, c)
         ON CONFLICT (symbol, last_updated) DO NOTHING`,
        [s.symbol, s.volume, days, prices, changes]
      );
    }
    console.log('[seed] Companies, index history and daily prices ready');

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

    // ── Demo portfolio (idempotent: skip if it already exists) ────────────────
    const existing = await client.query(
      'SELECT id FROM portfolios WHERE user_id = $1 AND name = $2 AND is_deleted = false',
      [userId, 'Main Portfolio']
    );
    if (existing.rows.length > 0) {
      console.log('[seed] Demo portfolio already exists, skipping holdings');
      await client.query('COMMIT');
      return;
    }

    const { rows: portRows } = await client.query(
      `INSERT INTO portfolios (user_id, name, description)
       VALUES ($1, $2, $3) RETURNING id`,
      [userId, 'Main Portfolio', 'My primary Shariah-compliant PSX portfolio']
    );
    const portfolioId = portRows[0].id;

    // ── Holdings ──────────────────────────────────────────────────────────────
    let totalInvested = 0;
    let totalValue = 0;
    let halalValue = 0;
    for (const stock of PSX_STOCKS) {
      const shares = Math.floor(rand() * 200) + 50;
      const avgCost = +(stock.price * (0.85 + rand() * 0.2)).toFixed(2);
      const invested = +(shares * avgCost).toFixed(2);
      const current = +(shares * stock.price).toFixed(2);
      const gain = current - invested;
      totalInvested += invested;
      totalValue += current;
      const status = statusBySymbol[stock.symbol];
      if (status === 'HALAL') halalValue += current;

      const { rows: [holding] } = await client.query(
        `INSERT INTO holdings
           (portfolio_id, symbol, company_name, sector, shares, avg_cost, current_price,
            invested_amount, current_value, gain_loss, gain_loss_percentage, shariah_status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         RETURNING id`,
        [portfolioId, stock.symbol, stock.name, stock.sector, shares, avgCost, stock.price,
          invested, current, gain.toFixed(2), ((gain / invested) * 100).toFixed(2),
          titleCase(status)]
      );

      // Two dividend payouts this year (~4-8% annual yield) so purification has income to work on.
      for (const month of [3, 9]) {
        const perShare = stock.price * (0.02 + rand() * 0.02);
        await client.query(
          `INSERT INTO dividends (holding_id, dividend_amount, payment_date)
           VALUES ($1, $2, make_date(EXTRACT(YEAR FROM CURRENT_DATE)::int, $3, 15))`,
          [holding.id, (shares * perShare).toFixed(2), month]
        );
      }
    }

    // Holdings mirror the screening table.
    await client.query(
      `UPDATE holdings h SET shariah_status = sc.status, compliance_score = sc.compliance_score
       FROM shariah_checks sc WHERE sc.symbol = h.symbol AND h.portfolio_id = $1`,
      [portfolioId]
    );

    await client.query(
      `UPDATE portfolios
         SET total_invested = $2, total_value = $3, total_gain = $4,
             gain_percentage = $5, halal_ratio = $6
       WHERE id = $1`,
      [portfolioId, totalInvested.toFixed(2), totalValue.toFixed(2),
        (totalValue - totalInvested).toFixed(2),
        (((totalValue - totalInvested) / totalInvested) * 100).toFixed(2),
        ((halalValue / totalValue) * 100).toFixed(2)]
    );
    console.log(`[seed] Inserted ${PSX_STOCKS.length} holdings into portfolio ${portfolioId}`);

    await client.query('COMMIT');
    console.log('[seed] Done. Log in with demo@hisaabai.com / Demo@1234');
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
