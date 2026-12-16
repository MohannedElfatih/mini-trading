import { describe, expect, it } from 'vitest';
import {
  formatCompactCurrency,
  formatCompactNumber,
  formatCurrency,
  formatPercent,
  formatSignedDelta,
  formatVolume,
} from './formatters';

describe('formatters', () => {
  it('formatCurrency', () => {
    expect(formatCurrency(1234.5)).toBe('$1,234.50');
    expect(formatCurrency(0)).toBe('$0.00');
    expect(formatCurrency(-5)).toBe('-$5.00');
  });

  it('formatSignedDelta', () => {
    expect(formatSignedDelta(1.234)).toBe('+$1.23');
    expect(formatSignedDelta(-1.236)).toBe('-$1.24');
    expect(formatSignedDelta(0.001)).toBe('$0.00');
  });

  it('formatPercent', () => {
    expect(formatPercent(1.256)).toBe('+1.26%');
    expect(formatPercent(-0.5)).toBe('-0.50%');
    expect(formatPercent(0)).toBe('0.00%');
    expect(formatPercent(2, false)).toBe('2.00%');
  });

  it('formatCompactNumber', () => {
    expect(formatCompactNumber(950)).toBe('950');
    expect(formatCompactNumber(1500)).toBe('1.5K');
    expect(formatCompactNumber(2_500_000)).toBe('2.50M');
    expect(formatCompactNumber(3_450_000_000)).toBe('3.45B');
    expect(formatCompactNumber(1.2e12)).toBe('1.20T');
    expect(formatCompactNumber(-2_500_000)).toBe('-2.50M');
  });

  it('formatCompactCurrency', () => {
    expect(formatCompactCurrency(3_450_000_000_000)).toBe('$3.45T');
    expect(formatCompactCurrency(-1500)).toBe('-$1.5K');
  });

  it('formatVolume', () => {
    expect(formatVolume(54_000_000)).toBe('54.00M');
  });

  it.each([NaN, Infinity, -Infinity])(
    'returns the placeholder for %s',
    (value) => {
      for (const fn of [
        formatCurrency,
        formatSignedDelta,
        formatPercent,
        formatCompactNumber,
        formatCompactCurrency,
        formatVolume,
      ]) {
        expect(fn(value)).toBe('—');
      }
    },
  );
});
