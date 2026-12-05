import type { HistoricalDate } from './schema.ts';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

function formatYear(year: number): string {
  return year < 0 ? `${-year} BC` : String(year);
}

/**
 * Formats a historical date for display:
 * `1346`, `c. 1469`, `1601–1609`, `February 1877`, `19 February 1877`, `300 BC`.
 */
export function formatHistoricalDate(date: HistoricalDate): string {
  const prefix = date.circa ? 'c. ' : '';
  if (date.endYear !== undefined) {
    return `${prefix}${formatYear(date.year)}–${formatYear(date.endYear)}`;
  }
  const parts: string[] = [];
  if (date.day !== undefined) parts.push(String(date.day));
  if (date.month !== undefined) parts.push(MONTHS[date.month - 1] ?? '');
  parts.push(formatYear(date.year));
  return prefix + parts.join(' ');
}
