import { describe, it, expect } from 'vitest';
import { hasRole } from './roles';

describe('hasRole', () => {
  it('returns true when role is in allowed list', () => {
    expect(hasRole('admin', ['admin', 'staff'])).toBe(true);
  });

  it('returns false when role is missing', () => {
    expect(hasRole('student', ['admin', 'staff'])).toBe(false);
  });

  it('returns false for undefined role', () => {
    expect(hasRole(undefined, ['admin'])).toBe(false);
  });
});
