import { describe, it, expect } from '@jest/globals';
import { createHoldingSchema } from '../../validators/holdingsValidator.js';
import { registerSchema } from '../../validators/authValidator.js';

const holding = { symbol: 'ENGRO', shares: 10, avgCost: 300, currentPrice: 350 };

describe('createHoldingSchema', () => {
  it.each(['HBL', 'SYS', 'LUCK', 'ENGRO', 'NETSOL'])('accepts real PSX ticker %s', (symbol) => {
    expect(createHoldingSchema.validate({ ...holding, symbol }).error).toBeUndefined();
  });

  it('uppercases lowercase symbols', () => {
    expect(createHoldingSchema.validate({ ...holding, symbol: 'engro' }).value.symbol).toBe('ENGRO');
  });

  it.each(['A', 'TOOLONGSYMBOL', 'EN-GRO', ''])('rejects invalid symbol %p', (symbol) => {
    expect(createHoldingSchema.validate({ ...holding, symbol }).error).toBeDefined();
  });

  it('rejects non-positive share counts', () => {
    expect(createHoldingSchema.validate({ ...holding, shares: 0 }).error).toBeDefined();
  });
});

describe('registerSchema', () => {
  const user = { email: 'a@b.com', password: 'Passw0rdX', firstName: 'Sara', lastName: 'Khan' };

  it('accepts a valid registration', () => {
    expect(registerSchema.validate(user).error).toBeUndefined();
  });

  it('requires upper, lower and digit in the password', () => {
    expect(registerSchema.validate({ ...user, password: 'alllowercase1' }).error).toBeDefined();
  });
});
