import { describe, it, expect } from 'vitest';
import { getNextTimerValue } from './MockTest';

describe('mock timer logic', () => {
  it('decrements positive values', () => {
    expect(getNextTimerValue(10)).toBe(9);
  });

  it('floors at zero when near expiry', () => {
    expect(getNextTimerValue(1)).toBe(0);
    expect(getNextTimerValue(0)).toBe(0);
  });
});
