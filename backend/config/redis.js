import { createClient } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

// node-redis v4 ignores top-level host/port, so they must go under `socket`.
const client = createClient({
  socket: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
  },
  password: process.env.REDIS_PASSWORD || undefined,
  database: parseInt(process.env.REDIS_DB || '0'),
});

client.on('error', (err) => {
  console.error('Redis Client Error', err);
});

client.on('connect', () => {
  console.log('✅ Redis connected');
});

export const connectRedis = async () => {
  try {
    await client.connect();
  } catch (error) {
    console.error('Redis connection error:', error);
  }
};

export const getFromCache = async (key) => {
  try {
    const data = await client.get(key);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Error getting from cache:', error);
    return null;
  }
};

export const setInCache = async (key, value, expirySeconds = 60) => {
  try {
    await client.setEx(key, expirySeconds, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error('Error setting cache:', error);
    return false;
  }
};

export const deleteFromCache = async (key) => {
  try {
    await client.del(key);
    return true;
  } catch (error) {
    console.error('Error deleting from cache:', error);
    return false;
  }
};

export const flushCache = async () => {
  try {
    await client.flushDb();
    return true;
  } catch (error) {
    console.error('Error flushing cache:', error);
    return false;
  }
};

export default client;
