import { SLUG_PATTERN, slugify } from './slugify.js';

describe('slugify', () => {
  it.each([
    ['Áo khoác nam windbreaker nylon', 'ao-khoac-nam-windbreaker-nylon'],
    ['Áo sơ mi nam oxford silk', 'ao-so-mi-nam-oxford-silk'],
    ['Đồ thể thao Đẹp', 'do-the-thao-dep'],
    ['Áo thun V-neck (Modal)', 'ao-thun-v-neck-modal'],
    ['  nhiều   khoảng   trắng  ', 'nhieu-khoang-trang'],
    ['Size 2XL / 100%', 'size-2xl-100'],
  ])('turns %p into %p', (text, expected) => {
    expect(slugify(text)).toBe(expected);
  });

  it('returns an empty string when nothing is left', () => {
    expect(slugify('***')).toBe('');
    expect(slugify('')).toBe('');
  });

  it('handles text typed with decomposed accents', () => {
    expect(slugify('A\u0301o')).toBe('ao');
  });

  it('only produces slugs the pattern accepts', () => {
    expect(SLUG_PATTERN.test(slugify('Áo khoác nam -- Daily Wear!'))).toBe(true);
  });
});

describe('SLUG_PATTERN', () => {
  it.each(['a', 'ao-thun', 'ao-thun-2', '2xl'])('accepts %p', (slug) => {
    expect(SLUG_PATTERN.test(slug)).toBe(true);
  });

  it.each(['', 'Ao', 'ao thun', 'ao_thun', '-ao', 'ao-', 'ao--thun', 'áo', 'ao/thun'])(
    'rejects %p',
    (slug) => {
      expect(SLUG_PATTERN.test(slug)).toBe(false);
    }
  );
});
