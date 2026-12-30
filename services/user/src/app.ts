import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { authErrorHandler } from './middleware/auth-error-handler.js';
import { addressesRouter } from './resources/addresses/routes/addresses.routes.js';
import { usersRouter } from './resources/users/routes/users.routes.js';

const PAYLOAD_TOO_LARGE = 413;
const UNSUPPORTED_MEDIA_TYPE = 415;

export const app = express();

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'user' });
});

app.use('/api/users', usersRouter);
app.use('/api/addresses', addressesRouter);

app.use(authErrorHandler);

const exposedClientErrorStatus = (err: unknown): number | undefined => {
  if (typeof err !== 'object' || err === null) return undefined;
  const { status, expose } = err as { status?: unknown; expose?: unknown };
  return expose === true && typeof status === 'number' && status >= 400 && status < 500
    ? status
    : undefined;
};

const clientErrorMessage = (status: number): string => {
  if (status === PAYLOAD_TOO_LARGE) return 'Request body too large';
  if (status === UNSUPPORTED_MEDIA_TYPE) return 'Unsupported media type';
  return 'Invalid request body';
};

const property = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined;

const describeError = (err: unknown) => {
  if (!(err instanceof Error)) return { name: typeof err };
  const original = property(err, 'original');
  return {
    name: err.name,
    code: property(original, 'code'),
    constraint: property(original, 'constraint'),
  };
};

const isMalformedPath = (err: unknown): boolean =>
  err instanceof URIError && 'status' in err && err.status === 400;

app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (isMalformedPath(err)) {
    res.status(400).json({ error: 'Invalid path parameters' });
    return;
  }
  const clientStatus = exposedClientErrorStatus(err);
  if (clientStatus !== undefined) {
    res.status(clientStatus).json({ error: clientErrorMessage(clientStatus) });
    return;
  }
  console.error('request failed', describeError(err));
  if (res.headersSent) {
    next(err);
    return;
  }
  res.status(500).json({ error: 'Internal server error' });
});
