import { AppLayout } from '@/components/app-layout/AppLayout';
import { ROUTE_NAMES } from '@/config/routeNames';
import AddressesPage from '@/routes/addresses/AddressesPage';
import CartPage from '@/routes/cart/CartPage';
import LoginPage from '@/routes/login/LoginPage';
import NotFound from '@/routes/not-found';
import ProductDetailPage from '@/routes/product-detail/ProductDetailPage';
import ProductListPage from '@/routes/products/ProductListPage';
import type { AppRoute } from '@/routes-config/types';

export const ROUTES: AppRoute[] = [
  {
    path: ROUTE_NAMES.home,
    key: 'layout',
    component: AppLayout,
    routes: [
      { path: ROUTE_NAMES.home, key: 'products', component: ProductListPage },
      { path: ROUTE_NAMES.product, key: 'product', component: ProductDetailPage },
      { path: ROUTE_NAMES.login, key: 'login', component: LoginPage },
      { path: ROUTE_NAMES.cart, key: 'cart', loginRequired: true, component: CartPage },
      {
        path: ROUTE_NAMES.addresses,
        key: 'addresses',
        loginRequired: true,
        component: AddressesPage,
      },
      { path: '*', key: 'not-found', component: NotFound },
    ],
  },
];
