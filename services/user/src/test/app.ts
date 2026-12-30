import type { Express } from 'express';
import { config } from '../config.js';
import { AUDIENCE, type AuthServer, startAuthServer } from './auth-server.js';

export type TestApp = {
  app: Express;
  authServer: AuthServer;
  bearer: (sub: string) => string;
};

export async function startTestApp(): Promise<TestApp> {
  const authServer = await startAuthServer();
  config.auth0.issuerBaseUrl = authServer.issuer;
  config.auth0.audience = AUDIENCE;
  const { app } = await import('../app.js');
  return { app, authServer, bearer: (sub) => `Bearer ${authServer.signToken({ sub })}` };
}
