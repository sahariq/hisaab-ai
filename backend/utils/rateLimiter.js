import pool from '../config/database.js';
import { getFromCache, setInCache } from '../config/redis.js';

const DEFAULT_LIMIT = 20; // requests per minute
const WINDOW_SIZE = 60; // seconds

/**
 * Check if user has exceeded rate limit
 */
export const checkRateLimit = async (userId, endpoint = 'ai_chat') => {
  try {
    const cacheKey = `rate_limit:${userId}:${endpoint}`;

    // Check Redis cache first for performance
    const cached = await getFromCache(cacheKey);
    if (cached) {
      const { count, resetTime } = cached;
      const now = Date.now();

      if (now < resetTime) {
        if (count >= DEFAULT_LIMIT) {
          return {
            allowed: false,
            remaining: 0,
            resetTime,
            retryAfter: Math.ceil((resetTime - now) / 1000)
          };
        }

        // Increment count
        const newCount = count + 1;
        const newCached = { count: newCount, resetTime };
        await setInCache(cacheKey, newCached, Math.ceil((resetTime - now) / 1000));

        return {
          allowed: true,
          remaining: DEFAULT_LIMIT - newCount,
          resetTime,
          retryAfter: 0
        };
      } else {
        // Window expired, reset
        const newResetTime = Date.now() + WINDOW_SIZE * 1000;
        const newCached = { count: 1, resetTime: newResetTime };
        await setInCache(cacheKey, newCached, WINDOW_SIZE);

        return {
          allowed: true,
          remaining: DEFAULT_LIMIT - 1,
          resetTime: newResetTime,
          retryAfter: 0
        };
      }
    }

    // Check database for existing rate limit record
    const now = new Date();
    const windowStart = new Date(now.getTime() - WINDOW_SIZE * 1000);

    const result = await pool.query(
      `SELECT id, request_count, window_end
       FROM rate_limits
       WHERE user_id = $1 AND endpoint = $2 AND window_end > $3
       ORDER BY window_end DESC
       LIMIT 1`,
      [userId, endpoint, windowStart]
    );

    if (result.rows.length > 0) {
      const record = result.rows[0];
      const windowEnd = new Date(record.window_end);
      const count = record.request_count;

      if (count >= DEFAULT_LIMIT) {
        // Cache the limit status
        const resetTime = windowEnd.getTime();
        await setInCache(cacheKey, { count, resetTime }, Math.ceil((resetTime - now.getTime()) / 1000));

        return {
          allowed: false,
          remaining: 0,
          resetTime,
          retryAfter: Math.ceil((resetTime - now.getTime()) / 1000)
        };
      }

      // Increment count
      await pool.query(
        `UPDATE rate_limits SET request_count = request_count + 1 WHERE id = $1`,
        [record.id]
      );

      const newCount = count + 1;
      const resetTime = windowEnd.getTime();
      const newCached = { count: newCount, resetTime };
      await setInCache(cacheKey, newCached, Math.ceil((resetTime - now.getTime()) / 1000));

      return {
        allowed: true,
        remaining: DEFAULT_LIMIT - newCount,
        resetTime,
        retryAfter: 0
      };
    }

    // Create new rate limit record
    const windowEnd = new Date(now.getTime() + WINDOW_SIZE * 1000);

    await pool.query(
      `INSERT INTO rate_limits (user_id, endpoint, request_count, window_start, window_end, created_at)
       VALUES ($1, $2, 1, $3, $4, CURRENT_TIMESTAMP)`,
      [userId, endpoint, now, windowEnd]
    );

    // Cache the new limit
    const resetTime = windowEnd.getTime();
    const newCached = { count: 1, resetTime };
    await setInCache(cacheKey, newCached, WINDOW_SIZE);

    return {
      allowed: true,
      remaining: DEFAULT_LIMIT - 1,
      resetTime,
      retryAfter: 0
    };
  } catch (error) {
    console.error('Error checking rate limit:', error);
    // On error, allow the request but log it
    return {
      allowed: true,
      remaining: DEFAULT_LIMIT,
      resetTime: Date.now() + WINDOW_SIZE * 1000,
      retryAfter: 0,
      error: error.message
    };
  }
};

/**
 * Clean up expired rate limit records (run periodically)
 */
export const cleanupExpiredLimits = async () => {
  try {
    const result = await pool.query(
      `DELETE FROM rate_limits WHERE window_end < CURRENT_TIMESTAMP`
    );

    console.log(`✅ Cleaned up ${result.rowCount} expired rate limit records`);
    return result.rowCount;
  } catch (error) {
    console.error('Error cleaning up rate limits:', error);
    return 0;
  }
};

/**
 * Get user's current rate limit status
 */
export const getRateLimitStatus = async (userId, endpoint = 'ai_chat') => {
  try {
    const now = new Date();
    const windowStart = new Date(now.getTime() - WINDOW_SIZE * 1000);

    const result = await pool.query(
      `SELECT request_count, window_end
       FROM rate_limits
       WHERE user_id = $1 AND endpoint = $2 AND window_end > $3
       ORDER BY window_end DESC
       LIMIT 1`,
      [userId, endpoint, windowStart]
    );

    if (result.rows.length > 0) {
      const record = result.rows[0];
      const windowEnd = new Date(record.window_end);

      return {
        used: record.request_count,
        limit: DEFAULT_LIMIT,
        remaining: Math.max(0, DEFAULT_LIMIT - record.request_count),
        resetTime: windowEnd,
        resetIn: Math.ceil((windowEnd.getTime() - now.getTime()) / 1000)
      };
    }

    return {
      used: 0,
      limit: DEFAULT_LIMIT,
      remaining: DEFAULT_LIMIT,
      resetTime: new Date(now.getTime() + WINDOW_SIZE * 1000),
      resetIn: WINDOW_SIZE
    };
  } catch (error) {
    console.error('Error getting rate limit status:', error);
    return {
      used: 0,
      limit: DEFAULT_LIMIT,
      remaining: DEFAULT_LIMIT,
      error: error.message
    };
  }
};

/**
 * Reset rate limit for a user (admin function)
 */
export const resetRateLimit = async (userId, endpoint = 'ai_chat') => {
  try {
    const result = await pool.query(
      `DELETE FROM rate_limits WHERE user_id = $1 AND endpoint = $2`,
      [userId, endpoint]
    );

    // Clear cache
    const cacheKey = `rate_limit:${userId}:${endpoint}`;
    await getFromCache(cacheKey); // This will clear it if needed

    return {
      success: true,
      message: `Rate limit reset for user ${userId}`,
      deletedRecords: result.rowCount
    };
  } catch (error) {
    console.error('Error resetting rate limit:', error);
    return {
      success: false,
      error: error.message
    };
  }
};
