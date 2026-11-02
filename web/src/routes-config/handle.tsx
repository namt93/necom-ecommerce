import type { ReactElement } from 'react';
import { Outlet, Route, Routes } from 'react-router';
import { PrivateRoute } from '@/routes-config/PrivateRoute';
import type { AppRoute } from '@/routes-config/types';

export function renderRoute(route: AppRoute): ReactElement {
  const Component = route.component;
  const content = Component ? <Component /> : <Outlet />;

  return (
    <Route
      key={route.key}
      path={route.path}
      element={
        route.loginRequired ? <PrivateRoute>{content}</PrivateRoute> : content
      }
    >
      {route.routes?.map(renderRoute)}
    </Route>
  );
}

export interface Props {
  routes: AppRoute[];
}

export function RenderRoutes({ routes }: Props) {
  return <Routes>{routes.map(renderRoute)}</Routes>;
}
