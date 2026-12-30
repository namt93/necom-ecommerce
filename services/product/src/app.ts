import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { productsRouter } from './resources/products/routes/products.routes.js';

const MAX_BODY_SIZE = '10kb';
const PAYLOAD_TOO_LARGE = 413;
const UNSUPPORTED_MEDIA_TYPE = 415;

export const app = express();

app.use(express.json({ limit: MAX_BODY_SIZE }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'product' });
});

app.use('/api/products', productsRouter);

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
  console.error(err);
  if (res.headersSent) {
    next(err);
    return;
  }
  res.status(500).json({ error: 'Internal server error' });
});
