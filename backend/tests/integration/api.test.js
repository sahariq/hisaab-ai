/**
 * End-to-end API tests against a real PostgreSQL database.
 * Requires the schema to be migrated: `docker compose up -d db redis && npm run migrate`.
 */
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import http from 'http';
import app from '../../app.js';
import pool from '../../config/database.js';
import redis from '../../config/redis.js';

const email = `it-${Date.now()}@example.com`;
let token;
let portfolioId;
const auth = () => ({ Authorization: `Bearer ${token}` });

beforeAll(async () => {
  await redis.connect().catch(() => {}); // cache is optional; endpoints fall back without it
});

afterAll(async () => {
  await pool.query('DELETE FROM users WHERE email = $1', [email]);
  await pool.end();
  if (redis.isOpen) await redis.quit();
});

describe('auth', () => {
  it('registers a user and returns a JWT', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email, password: 'Passw0rdX', firstName: 'Test', lastName: 'User' })
      .expect(201);
    token = res.body.data.token;
    expect(token).toBeTruthy();
  });

  it('rejects protected routes without a token', async () => {
    await request(app).get('/api/portfolio').expect(401);
  });

  it('returns the current user', async () => {
    const res = await request(app).get('/api/auth/me').set(auth()).expect(200);
    expect(res.body.data.email).toBe(email);
  });
});

describe('portfolio and holdings', () => {
  it('creates a portfolio', async () => {
    const res = await request(app).post('/api/portfolio').set(auth()).send({ name: 'Integration' }).expect(201);
    portfolioId = res.body.data.id;
  });

  it('adds holdings with 3- and 5-letter PSX tickers', async () => {
    for (const symbol of ['HBL', 'ENGRO']) {
      await request(app)
        .post(`/api/portfolio/${portfolioId}/holdings`)
        .set(auth())
        .send({ symbol, shares: 100, avgCost: 100, currentPrice: 120 })
        .expect(201);
    }
    const res = await request(app).get(`/api/portfolio/${portfolioId}/holdings`).set(auth()).expect(200);
    expect(res.body.data.map((h) => h.symbol).sort()).toEqual(['ENGRO', 'HBL']);
  });

  it('does not let another user read the portfolio', async () => {
    const other = await request(app)
      .post('/api/auth/register')
      .send({ email: `other-${email}`, password: 'Passw0rdX', firstName: 'Other', lastName: 'User' });
    const res = await request(app)
      .get(`/api/portfolio/${portfolioId}`)
      .set({ Authorization: `Bearer ${other.body.data.token}` });
    expect([403, 404]).toContain(res.status);
    await pool.query('DELETE FROM users WHERE email = $1', [`other-${email}`]);
  });
});

describe('shariah compliance', () => {
  it('screens a stock against all six KMI criteria (requires npm run seed)', async () => {
    const res = await request(app).get('/api/shariah/check/PSO').set(auth()).expect(200);
    expect(res.body.data.status).toBe('DOUBTFUL'); // demo PSO carries 41% interest-bearing debt
    expect(res.body.data.debtRatio).toBeCloseTo(0.41);
  });

  it('returns numeric portfolio breakdowns (DECIMAL columns are parsed, not concatenated)', async () => {
    const res = await request(app).get(`/api/shariah/portfolio/${portfolioId}`).set(auth()).expect(200);
    const { halalValue, doubtfulValue, haramValue, totalValue, overallCompliancePercentage } = res.body.data;
    for (const v of [halalValue, doubtfulValue, haramValue, totalValue, overallCompliancePercentage]) {
      expect(typeof v).toBe('number');
    }
    expect(halalValue + doubtfulValue + haramValue).toBeCloseTo(totalValue, 2);
  });
});

describe('purification', () => {
  it('purifies 100% of dividends from a haram holding', async () => {
    // HBL is a conventional bank -> stored as 'Haram'. Record a dividend against it.
    const { rows } = await pool.query(
      `SELECT id FROM holdings WHERE portfolio_id = $1 AND symbol = 'HBL'`, [portfolioId]
    );
    await pool.query(
      `UPDATE holdings SET shariah_status = 'Haram' WHERE id = $1`, [rows[0].id]
    );
    await pool.query(
      `INSERT INTO dividends (holding_id, dividend_amount, payment_date) VALUES ($1, 1500, CURRENT_DATE)`,
      [rows[0].id]
    );

    const res = await request(app)
      .get('/api/purification')
      .query({ portfolioId })
      .set(auth())
      .expect(200);
    expect(res.body.data.totalPurification).toBe(1500);
  });
});

describe('AI analyst', () => {
  it('quotes the same purification total as the purification endpoint', async () => {
    const calc = await request(app).get('/api/purification').query({ portfolioId }).set(auth()).expect(200);
    const chat = await request(app)
      .post('/api/ai/chat')
      .set(auth())
      .send({ message: 'Calculate purification', portfolioId })
      .expect(200);
    const total = Math.round(calc.body.data.totalPurification).toLocaleString('en-PK');
    expect(chat.body.data.message).toContain(`Rs ${total}`);
  });

  it('sends portfolio context to an OpenAI-compatible provider and returns its reply', async () => {
    // Stand-in for Groq/OpenAI: records the request and answers in the chat-completions format.
    let received;
    const fake = http.createServer((req, res) => {
      let body = '';
      req.on('data', (c) => { body += c; });
      req.on('end', () => {
        received = { url: req.url, auth: req.headers.authorization, body: JSON.parse(body) };
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({
          choices: [{ message: { role: 'assistant', content: 'LLM says: diversify.' } }],
          usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
        }));
      });
    });
    await new Promise((r) => fake.listen(0, r));
    Object.assign(process.env, {
      OPENAI_API_KEY: 'test-key',
      OPENAI_BASE_URL: `http://127.0.0.1:${fake.address().port}/v1/`,
      OPENAI_MODEL: 'test-model',
    });

    try {
      const res = await request(app)
        .post('/api/ai/chat')
        .set(auth())
        .send({ message: 'Analyze my portfolio', portfolioId })
        .expect(200);

      expect(res.body.data).toMatchObject({ source: 'llm', message: 'LLM says: diversify.' });
      expect(received.url).toBe('/v1/chat/completions');
      expect(received.auth).toBe('Bearer test-key');
      expect(received.body.model).toBe('test-model');
      expect(received.body.messages[0].role).toBe('system');
      expect(received.body.messages.at(-1)).toEqual({ role: 'user', content: 'Analyze my portfolio' });
    } finally {
      delete process.env.OPENAI_API_KEY;
      delete process.env.OPENAI_BASE_URL;
      delete process.env.OPENAI_MODEL;
      await new Promise((r) => fake.close(r));
    }
  });

  it("won't continue another user's conversation", async () => {
    const first = await request(app).post('/api/ai/chat').set(auth()).send({ message: 'Market outlook' }).expect(200);
    const other = await request(app)
      .post('/api/auth/register')
      .send({ email: `convo-${email}`, password: 'Passw0rdX', firstName: 'Other', lastName: 'User' });
    await request(app)
      .post('/api/ai/chat')
      .set({ Authorization: `Bearer ${other.body.data.token}` })
      .send({ message: 'What did we discuss?', conversationId: first.body.data.conversationId })
      .expect(404);
    await pool.query('DELETE FROM users WHERE email = $1', [`convo-${email}`]);
  });

  it("won't reveal another user's portfolio", async () => {
    const other = await request(app)
      .post('/api/auth/register')
      .send({ email: `snoop-${email}`, password: 'Passw0rdX', firstName: 'Other', lastName: 'User' });
    const res = await request(app)
      .post('/api/ai/chat')
      .set({ Authorization: `Bearer ${other.body.data.token}` })
      .send({ message: 'Calculate purification', portfolioId })
      .expect(200);
    await pool.query('DELETE FROM users WHERE email = $1', [`snoop-${email}`]);
    expect(res.body.data.message).not.toMatch(/Rs \d/);
  });
});

describe('exports', () => {
  it.each([
    ['csv', /text\/csv/],
    ['pdf', /application\/pdf/],
  ])('downloads a %s report via a one-time token', async (type, contentType) => {
    const tokenRes = await request(app).get(`/api/export/portfolio/${portfolioId}/${type}`).set(auth()).expect(200);
    const res = await request(app).get(`/api/export/download/${tokenRes.body.data.token}`).set(auth()).expect(200);
    expect(res.headers['content-type']).toMatch(contentType);
  });

  it('rejects made-up, reused and other users\' download tokens', async () => {
    await request(app).get('/api/export/download/not-a-real-token').set(auth()).expect(404);

    const { body } = await request(app).get(`/api/export/portfolio/${portfolioId}/csv`).set(auth()).expect(200);
    const other = await request(app)
      .post('/api/auth/register')
      .send({ email: `thief-${email}`, password: 'Passw0rdX', firstName: 'Other', lastName: 'User' });
    await request(app)
      .get(`/api/export/download/${body.data.token}`)
      .set({ Authorization: `Bearer ${other.body.data.token}` })
      .expect(404);
    await pool.query('DELETE FROM users WHERE email = $1', [`thief-${email}`]);

    await request(app).get(`/api/export/download/${body.data.token}`).set(auth()).expect(200);
    await request(app).get(`/api/export/download/${body.data.token}`).set(auth()).expect(404); // single use
  });
});

describe('market data', () => {
  it('returns named index values with a day change', async () => {
    const res = await request(app).get('/api/market/kmi30').set(auth()).expect(200);
    expect(res.body.data.name).toBe('KMI-30');
    expect(typeof res.body.data.value).toBe('number');
  });

  it('returns 404, not 500, for a ticker with no price data', async () => {
    await request(app).get('/api/market/live/ZZZZ').set(auth()).expect(404);
  });

  it('treats a malicious days parameter as data, not SQL', async () => {
    await request(app)
      .get('/api/market/historical/ENGRO')
      .query({ interval: 'hourly', days: "1'; DROP TABLE users; --" })
      .set(auth())
      .expect(200);
    const { rows } = await pool.query(`SELECT to_regclass('public.users') AS t`);
    expect(rows[0].t).toBe('users');
  });

  it('does not leak database errors to clients', async () => {
    const res = await request(app).get('/api/visualization/not-a-number/statistics').set(auth());
    expect(JSON.stringify(res.body)).not.toMatch(/syntax|relation|column/i);
  });
});
