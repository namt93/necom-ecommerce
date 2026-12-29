import { formatPhone } from './formatPhone';

describe('formatPhone', () => {
  it('groups a 10 digit number as 4, 3 and 3', () => {
    expect(formatPhone('0901234567')).toBe('0901 234 567');
  });

  it('leaves any other value unchanged', () => {
    expect(formatPhone('12345')).toBe('12345');
  });
});
