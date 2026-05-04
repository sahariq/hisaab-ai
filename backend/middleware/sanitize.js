// XSS prevention via recursive string sanitization — no external deps needed.
const SCRIPT_RE = /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi;
const EVENT_RE = /\son\w+\s*=/gi;
const HREF_JS_RE = /href\s*=\s*["']?\s*javascript:/gi;
const NULL_BYTE_RE = /\0/g;

const sanitizeString = (str) =>
  str
    .replace(NULL_BYTE_RE, '')
    .replace(SCRIPT_RE, '')
    .replace(EVENT_RE, '')
    .replace(HREF_JS_RE, 'href="#"');

const sanitizeValue = (value) => {
  if (typeof value === 'string') return sanitizeString(value);
  if (Array.isArray(value)) return value.map(sanitizeValue);
  if (value !== null && typeof value === 'object') return sanitizeObject(value);
  return value;
};

const sanitizeObject = (obj) => {
  const cleaned = {};
  for (const [key, val] of Object.entries(obj)) {
    cleaned[key] = sanitizeValue(val);
  }
  return cleaned;
};

export const sanitizeBody = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  next();
};

export const sanitizeQuery = (req, res, next) => {
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeObject(req.query);
  }
  next();
};

export const sanitizeParams = (req, res, next) => {
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeObject(req.params);
  }
  next();
};

export const sanitizeAll = (req, res, next) => {
  sanitizeBody(req, res, () => {});
  sanitizeQuery(req, res, () => {});
  sanitizeParams(req, res, () => {});
  next();
};
