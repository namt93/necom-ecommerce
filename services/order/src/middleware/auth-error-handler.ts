import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from 'express-oauth2-jwt-bearer';

const UNAUTHORIZED = 401;
const FORBIDDEN = 403;

export function authErrorHandler(err: unknown, _req: Request, res: Response, next: NextFunction) {
  if (!(err instanceof UnauthorizedError) || res.headersSent) {
    next(err);
    return;
  }
  const status = err.status === FORBIDDEN ? FORBIDDEN : UNAUTHORIZED;
  const wwwAuthenticate = err.headers['WWW-Authenticate'];
  if (wwwAuthenticate) {
    res.set('WWW-Authenticate', wwwAuthenticate);
  }
  res.status(status).json({ error: status === FORBIDDEN ? 'Forbidden' : 'Unauthorized' });
}
