import type { Request } from 'express';
import { UnauthorizedError } from 'express-oauth2-jwt-bearer';

export function requireSub(req: Request): string {
  const sub = req.auth?.payload.sub;
  if (typeof sub !== 'string' || sub === '') {
    throw new UnauthorizedError();
  }
  return sub;
}
