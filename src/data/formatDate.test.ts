import { describe, expect, it } from 'vitest';
import { formatHistoricalDate } from './formatDate.ts';

describe('formatHistoricalDate', () => {
  it.each([
    [{ year: 1346 }, '1346'],
    [{ year: 1469, circa: true }, 'c. 1469'],
    [{ year: 1601, endYear: 1609 }, '1601–1609'],
    [{ year: 1877, month: 2 }, 'February 1877'],
    [{ year: 1877, month: 2, day: 19 }, '19 February 1877'],
    [{ year: -300, circa: true }, 'c. 300 BC'],
  ])('formats %o as "%s"', (date, expected) => {
    expect(formatHistoricalDate(date)).toBe(expected);
  });
});
