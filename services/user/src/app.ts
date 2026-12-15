import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { authErrorHandler } from './middleware/auth-error-handler.js';
import { usersRouter } from './resources/users/routes/users.routes.js';

export const app = express();

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'user' });
});

app.use('/api/users', usersRouter);

app.use(authErrorHandler);

app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  console.error(err);
  if (res.headersSent) {
    next(err);
    return;
  }
  res.status(500).json({ error: 'Internal server error' });
});
