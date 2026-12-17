import { describe, it, expect, jest } from '@jest/globals';
import { generateToken, verifyToken } from '../../utils/jwt.js';
import { authMiddleware } from '../../middleware/auth.js';

const run = (authorization) => {
  const req = { headers: authorization ? { authorization } : {} };
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const next = jest.fn();
  authMiddleware(req, res, next);
  return { req, res, next };
};

describe('JWT', () => {
  it('round-trips userId and email', () => {
    const payload = verifyToken(generateToken(42, 'a@b.com'));
    expect(payload).toMatchObject({ userId: 42, email: 'a@b.com' });
  });
});

describe('authMiddleware', () => {
  it('exposes the user id as req.user.userId (what every controller reads)', () => {
    const { req, next } = run(`Bearer ${generateToken(7, 'u@x.com')}`);
    expect(next).toHaveBeenCalled();
    expect(req.user.userId).toBe(7);
  });

  it('rejects a missing token with 401', () => {
    const { res, next } = run();
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('rejects a tampered token without leaking the verification error', () => {
    const { res } = run(`Bearer ${generateToken(7, 'u@x.com')}x`);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json.mock.calls[0][0]).toEqual({ success: false, message: 'Invalid or expired token' });
  });
});
