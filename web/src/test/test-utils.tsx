import type { ReactElement, ReactNode } from 'react';
import { ThemeProvider } from '@mui/material';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  render as rtlRender,
  renderHook as rtlRenderHook,
} from '@testing-library/react';
import type { RenderHookOptions, RenderOptions } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { theme } from '@/theme/theme';

export * from '@testing-library/react';

interface WrapperOptions {
  route?: string;
}

function createWrapper(route: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <ThemeProvider theme={theme}>
          <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
        </ThemeProvider>
      </QueryClientProvider>
    );
  };
}

export function render(
  ui: ReactElement,
  {
    route = '/',
    ...options
  }: WrapperOptions & Omit<RenderOptions, 'wrapper'> = {},
) {
  return rtlRender(ui, { wrapper: createWrapper(route), ...options });
}

export function renderHook<Result, Props>(
  callback: (props: Props) => Result,
  {
    route = '/',
    ...options
  }: WrapperOptions & Omit<RenderHookOptions<Props>, 'wrapper'> = {},
) {
  return rtlRenderHook(callback, { wrapper: createWrapper(route), ...options });
}
