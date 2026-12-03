import { render, screen } from '@/test/test-utils';
import { COPY } from '@/constants/copy';
import { ErrorBoundary } from './ErrorBoundary';

function Thrower(): never {
  throw new Error('render failed');
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe('ErrorBoundary', () => {
  it('renders its children when nothing throws', () => {
    render(
      <ErrorBoundary>
        <p>page content</p>
      </ErrorBoundary>,
    );

    expect(screen.getByText('page content')).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: COPY.errorBoundary.title }),
    ).not.toBeInTheDocument();
  });

  it('shows the fallback with a reload button when a child throws', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <ErrorBoundary>
        <p>page content</p>
        <Thrower />
      </ErrorBoundary>,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: COPY.errorBoundary.title }),
    ).toBeInTheDocument();
    expect(screen.getByText(COPY.errorBoundary.message)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: COPY.errorBoundary.reload }),
    ).toBeInTheDocument();
    expect(screen.queryByText('page content')).not.toBeInTheDocument();
  });
});
