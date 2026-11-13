import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@/test/test-utils';
import { COPY } from '@/constants/copy';
import { AppLayout } from './AppLayout';

const renderLayout = () =>
  render(
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<p>home content</p>} />
      </Route>
    </Routes>,
  );

describe('AppLayout', () => {
  it('links the logo to the home page', () => {
    renderLayout();

    const header = screen.getByRole('banner');
    expect(
      within(header).getByRole('link', { name: COPY.brand }),
    ).toHaveAttribute('href', '/');
  });

  it('shows the login and cart icons as links in the header', () => {
    renderLayout();

    const header = screen.getByRole('banner');
    expect(
      within(header).getByRole('link', { name: COPY.header.login }),
    ).toHaveAttribute('href', '/login');
    expect(
      within(header).getByRole('link', { name: COPY.header.cart }),
    ).toHaveAttribute('href', '/cart');
  });

  it('renders the page and the footer', () => {
    renderLayout();

    expect(screen.getByText('home content')).toBeInTheDocument();
    expect(screen.getByText(COPY.footer)).toBeInTheDocument();
  });
});
