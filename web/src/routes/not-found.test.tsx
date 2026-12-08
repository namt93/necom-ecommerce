import { render, screen } from '@/test/test-utils';
import { COPY } from '@/constants/copy';
import { ROUTE_NAMES } from '@/config/routeNames';
import NotFound from './not-found';

describe('NotFound', () => {
  it('explains the page is missing and links back home', () => {
    render(<NotFound />, { route: '/does-not-exist' });

    expect(
      screen.getByRole('heading', { level: 1, name: COPY.notFound.title })
    ).toBeInTheDocument();
    expect(screen.getByText(COPY.notFound.message)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: COPY.notFound.backHome })).toHaveAttribute(
      'href',
      ROUTE_NAMES.home
    );
  });
});
