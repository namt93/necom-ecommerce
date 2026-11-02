import { describe, expect, it } from 'vitest';
import { formatPrice } from './formatPrice';

const normalise = (value: string) => value.replace(/\s/g, ' ');

describe('formatPrice', () => {
  it('formats whole VND without dividing', () => {
    expect(normalise(formatPrice(199000))).toBe('199.000 ₫');
  });

  it('formats small amounts', () => {
    expect(normalise(formatPrice(500))).toBe('500 ₫');
  });

  it('formats millions with grouping', () => {
    expect(normalise(formatPrice(1250000))).toBe('1.250.000 ₫');
  });

  it('formats zero', () => {
    expect(normalise(formatPrice(0))).toBe('0 ₫');
  });
});
