import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@/test/test-utils';
import { COPY } from '@/constants/copy';
import { useQueryProducts } from '@/services/api/products';
import { RenderRoutes } from './handle';
import { ROUTES } from './routes';

vi.mock('@/services/api/products');

type ProductsQuery = ReturnType<typeof useQueryProducts>;

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(useQueryProducts).mockReturnValue({
    data: undefined,
    isPending: true,
    isError: false,
  } as ProductsQuery);
});

describe('ROUTES', () => {
  it('renders the product list inside the layout at the root URL', () => {
    render(<RenderRoutes routes={ROUTES} />, { route: '/' });

    expect(
      within(screen.getByRole('banner')).getByRole('img', { name: COPY.brand }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: COPY.products.heading }),
    ).toBeInTheDocument();
  });

  it('renders the not-found page for an unknown URL inside the layout', () => {
    render(<RenderRoutes routes={ROUTES} />, { route: '/does-not-exist' });

    expect(
      within(screen.getByRole('banner')).getByRole('img', { name: COPY.brand }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: COPY.notFound.title }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: COPY.products.heading }),
    ).not.toBeInTheDocument();
  });
});
