export const ROUTE_NAMES = {
  home: '/',
  login: '/login',
  cart: '/cart',
  product: '/products/:slug',
} as const;

export const productPath = (slug: string): string => `/products/${encodeURIComponent(slug)}`;
