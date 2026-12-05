import { describe, expect, it } from 'vitest';
import { clampYear, isYear, toYear } from './year';

const range = { earliest: 2398, latest: 3151 };

describe('Year', () => {
  it('is a finite year inside the range, fractions included', () => {
    expect(isYear(3050, range)).toBe(true);
    expect(isYear(3050.5, range)).toBe(true);
    expect(isYear(3050.25, range)).toBe(true);
    expect(isYear(2397, range)).toBe(false);
    expect(isYear(3152, range)).toBe(false);
    expect(isYear(-1, range)).toBe(false);
    expect(isYear(NaN, range)).toBe(false);
    expect(isYear(Infinity, range)).toBe(false);
  });

  it('comes from toYear only when in range', () => {
    expect(toYear(3050, range)).toBe(3050);
    expect(toYear(1000, range)).toBeUndefined();
  });

  it('clamps into the range, treating a non-number as the earliest year', () => {
    expect(clampYear(1000, range)).toBe(2398);
    expect(clampYear(4000, range)).toBe(3151);
    expect(clampYear(NaN, range)).toBe(2398);
    expect(() => clampYear(3000, { earliest: 10, latest: 5 })).toThrow();
  });
});
