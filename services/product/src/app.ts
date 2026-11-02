import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { productsRouter } from './resources/products/routes/products.routes.js';

export const app = express();

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'product' });
});

app.use('/api/products', productsRouter);

app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  console.error(err);
  if (res.headersSent) {
    next(err);
    return;
  }
  res.status(500).json({ error: 'Internal server error' });
});
