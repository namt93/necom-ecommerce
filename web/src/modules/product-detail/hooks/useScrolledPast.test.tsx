import { useRef } from 'react';
import { installIntersectionObserver } from '@/test/intersection-observer';
import { render, screen } from '@/test/test-utils';
import { useScrolledPast } from './useScrolledPast';

const TOP_ABOVE_VIEWPORT = -10;
const TOP_BELOW_VIEWPORT = 800;

function Probe() {
  const ref = useRef<HTMLDivElement>(null);
  const scrolledPast = useScrolledPast(ref);
  return (
    <div ref={ref} data-testid="target">
      {scrolledPast ? 'past' : 'visible'}
    </div>
  );
}

describe('useScrolledPast', () => {
  let fake: ReturnType<typeof installIntersectionObserver>;

  beforeEach(() => {
    fake = installIntersectionObserver();
  });

  afterEach(() => {
    fake.restore();
  });

  it('observes the element and starts as not scrolled past', () => {
    render(<Probe />);

    expect(fake.latest().observe).toHaveBeenCalledWith(screen.getByTestId('target'));
    expect(screen.getByTestId('target')).toHaveTextContent('visible');
  });

  it('is true once the element has left the viewport through the top', () => {
    render(<Probe />);

    fake.latest().emit(false, TOP_ABOVE_VIEWPORT, screen.getByTestId('target'));

    expect(screen.getByTestId('target')).toHaveTextContent('past');
  });

  it('stays false while the element is still below the viewport', () => {
    render(<Probe />);

    fake.latest().emit(false, TOP_BELOW_VIEWPORT, screen.getByTestId('target'));

    expect(screen.getByTestId('target')).toHaveTextContent('visible');
  });

  it('goes back to false when the element is visible again', () => {
    render(<Probe />);
    const target = screen.getByTestId('target');
    fake.latest().emit(false, TOP_ABOVE_VIEWPORT, target);

    fake.latest().emit(true, 0, target);

    expect(target).toHaveTextContent('visible');
  });

  it('disconnects on unmount', () => {
    const { unmount } = render(<Probe />);
    const observer = fake.latest();

    unmount();

    expect(observer.disconnect).toHaveBeenCalled();
  });

  it('does nothing when IntersectionObserver is not available', () => {
    Reflect.deleteProperty(window, 'IntersectionObserver');

    render(<Probe />);

    expect(screen.getByTestId('target')).toHaveTextContent('visible');
  });
});
