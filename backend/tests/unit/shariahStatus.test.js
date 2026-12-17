import { describe, it, expect } from '@jest/globals';
import { toAppStatus, toDbStatus } from '../../utils/shariahStatus.js';

describe('shariah status normalization', () => {
  it.each(['Halal', 'HALAL', 'halal', ' Halal '])('maps %p to HALAL for app code', (input) => {
    expect(toAppStatus(input)).toBe('HALAL');
  });

  it('maps app statuses to the title case required by the DB CHECK constraint', () => {
    expect(toDbStatus('HARAM')).toBe('Haram');
    expect(toDbStatus('DOUBTFUL')).toBe('Doubtful');
  });

  it('returns null for unknown values instead of guessing', () => {
    expect(toAppStatus('PASS')).toBeNull();
    expect(toDbStatus(undefined)).toBeNull();
  });
});
