#!/usr/bin/env node
// Standalone health check — exits 0 if healthy, 1 if not.
// Usage: node scripts/healthcheck.js [host] [port]
import http from 'http';

const HOST = process.env.HEALTH_HOST || process.argv[2] || 'localhost';
const PORT = process.env.PORT || process.argv[3] || 5000;
const TIMEOUT = 5000;

const options = {
  hostname: HOST,
  port: PORT,
  path: '/health',
  method: 'GET',
  timeout: TIMEOUT,
};

const req = http.request(options, (res) => {
  let body = '';
  res.on('data', (chunk) => (body += chunk));
  res.on('end', () => {
    if (res.statusCode === 200) {
      console.log(`[healthcheck] OK — ${HOST}:${PORT} responded ${res.statusCode}`);
      process.exit(0);
    } else {
      console.error(`[healthcheck] FAIL — status ${res.statusCode}: ${body}`);
      process.exit(1);
    }
  });
});

req.on('timeout', () => {
  console.error(`[healthcheck] FAIL — timeout after ${TIMEOUT}ms`);
  req.destroy();
  process.exit(1);
});

req.on('error', (err) => {
  console.error(`[healthcheck] FAIL — ${err.message}`);
  process.exit(1);
});

req.end();
