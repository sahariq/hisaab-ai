import { getFromCache, setInCache } from '../config/redis.js';

const LIMITS = {
  auth: { requests: 10, windowSeconds: 60 * 15 },      // 10 per 15 min
  market: { requests: 60, windowSeconds: 60 },           // 60 per min
  ai: { requests: 20, windowSeconds: 60 },               // 20 per min
  export: { requests: 10, windowSeconds: 60 * 5 },       // 10 per 5 min
  default: { requests: 100, windowSeconds: 60 },          // 100 per min
};

const getClientKey = (req) => {
  return (
    req.ip ||
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    'unknown'
  );
};

const makeKey = (type, identifier) => `rl:${type}:${identifier}`;

const applyLimit = (type) => async (req, res, next) => {
  if (process.env.NODE_ENV === 'test') return next();

  const { requests: limit, windowSeconds } = LIMITS[type] || LIMITS.default;
  const identifier = req.user?.userId
    ? `user:${req.user.userId}`
    : `ip:${getClientKey(req)}`;
  const key = makeKey(type, identifier);

  try {
    const now = Date.now();
    const cached = await getFromCache(key);

    if (cached) {
      const { count, resetAt } = cached;

      if (now < resetAt) {
        if (count >= limit) {
          const retryAfter = Math.ceil((resetAt - now) / 1000);
          res.set({
            'X-RateLimit-Limit': limit,
            'X-RateLimit-Remaining': 0,
            'X-RateLimit-Reset': Math.ceil(resetAt / 1000),
            'Retry-After': retryAfter,
          });
          return res.status(429).json({
            success: false,
            message: 'Too many requests. Please try again later.',
            retryAfter,
          });
        }

        const newCount = count + 1;
        const ttl = Math.ceil((resetAt - now) / 1000);
        await setInCache(key, { count: newCount, resetAt }, ttl);

        res.set({
          'X-RateLimit-Limit': limit,
          'X-RateLimit-Remaining': limit - newCount,
          'X-RateLimit-Reset': Math.ceil(resetAt / 1000),
        });
        return next();
      }
    }

    // New window
    const resetAt = now + windowSeconds * 1000;
    await setInCache(key, { count: 1, resetAt }, windowSeconds);

    res.set({
      'X-RateLimit-Limit': limit,
      'X-RateLimit-Remaining': limit - 1,
      'X-RateLimit-Reset': Math.ceil(resetAt / 1000),
    });
    next();
  } catch {
    // If Redis fails, allow the request through
    next();
  }
};

export const authRateLimiter = applyLimit('auth');
export const marketRateLimiter = applyLimit('market');
export const aiRateLimiter = applyLimit('ai');
export const exportRateLimiter = applyLimit('export');
export const defaultRateLimiter = applyLimit('default');
