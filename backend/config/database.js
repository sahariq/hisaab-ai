import pkg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool, types } = pkg;

// node-postgres returns NUMERIC/DECIMAL and BIGINT (e.g. COUNT(*)) as strings to avoid precision loss.
// Every value in this app (PKR amounts to 2dp, ratios, share counts, row counts) fits safely in a JS
// number, and string values caused bugs like '0' + '42812.50' concatenating instead of adding.
types.setTypeParser(types.builtins.NUMERIC, (v) => (v === null ? null : parseFloat(v)));
types.setTypeParser(types.builtins.INT8, (v) => (v === null ? null : parseInt(v, 10)));

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'hisaabai',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

export { pool };
export default pool;
