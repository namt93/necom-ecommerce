import { act, renderHook } from '@/test/test-utils';
import { useDebouncedValue } from './useDebouncedValue';

const renderDebounced = (value: string) =>
  renderHook(
    ({ current }: { current: string }) => useDebouncedValue(current, 400),
    { initialProps: { current: value } },
  );

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('useDebouncedValue', () => {
  it('returns the initial value straight away', () => {
    const { result } = renderDebounced('a');

    expect(result.current).toBe('a');
  });

  it('updates only after the delay', () => {
    const { result, rerender } = renderDebounced('a');

    rerender({ current: 'b' });
    act(() => jest.advanceTimersByTime(399));
    expect(result.current).toBe('a');

    act(() => jest.advanceTimersByTime(1));
    expect(result.current).toBe('b');
  });

  it('restarts the delay when the value changes again', () => {
    const { result, rerender } = renderDebounced('a');

    rerender({ current: 'b' });
    act(() => jest.advanceTimersByTime(300));
    rerender({ current: 'c' });
    act(() => jest.advanceTimersByTime(300));
    expect(result.current).toBe('a');

    act(() => jest.advanceTimersByTime(100));
    expect(result.current).toBe('c');
  });
});
