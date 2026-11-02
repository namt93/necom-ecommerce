import type { ComponentType } from 'react';

export type AppRoute = {
  path: string;
  key: string;
  loginRequired?: boolean;
  component?: ComponentType;
  routes?: AppRoute[];
};
