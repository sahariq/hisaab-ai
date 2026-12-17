#!/usr/bin/env node
// Database migration runner — applies backend/migrations/*.sql in order, each exactly once.
import { readFileSync, readdirSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pkg from 'pg';
import dotenv from 'dotenv';

dotenv.config({ path: path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.env') });

const { Client } = pkg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const client = new Client({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'hisaabai',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

const MIGRATIONS_TABLE = `
  CREATE TABLE IF NOT EXISTS _migrations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) UNIQUE NOT NULL,
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
`;

// Every .sql file in backend/migrations, applied once each in filename order.
const MIGRATIONS_DIR = path.join(__dirname, '..', 'migrations');
const MIGRATIONS = readdirSync(MIGRATIONS_DIR)
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((f) => ({ name: f.replace(/\.sql$/, ''), file: path.join(MIGRATIONS_DIR, f) }));

async function runMigrations() {
  console.log('[migrate] Connecting to database...');
  await client.connect();

  try {
    // Ensure migrations tracking table exists
    await client.query(MIGRATIONS_TABLE);

    for (const migration of MIGRATIONS) {
      const { rows } = await client.query(
        'SELECT id FROM _migrations WHERE name = $1',
        [migration.name]
      );

      if (rows.length > 0) {
        console.log(`[migrate] Skipping ${migration.name} (already applied)`);
        continue;
      }

      console.log(`[migrate] Applying ${migration.name}...`);
      const sql = readFileSync(migration.file, 'utf8');

      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO _migrations (name) VALUES ($1)', [migration.name]);
        await client.query('COMMIT');
        console.log(`[migrate] Applied ${migration.name}`);
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    }

    console.log('[migrate] All migrations completed successfully');
  } finally {
    await client.end();
  }
}

runMigrations().catch((err) => {
  console.error('[migrate] FAILED:', err.message);
  process.exit(1);
});
