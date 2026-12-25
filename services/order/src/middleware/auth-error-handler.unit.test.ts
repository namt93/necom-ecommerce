import type { Request, Response } from 'express';
import { InsufficientScopeError, UnauthorizedError } from 'express-oauth2-jwt-bearer';

import { authErrorHandler } from './auth-error-handler.js';

const run = (err: unknown, headersSent = false) => {
  const res = { headersSent, set: jest.fn(), status: jest.fn(), json: jest.fn() };
  res.status.mockReturnValue(res);
  const next = jest.fn();
  authErrorHandler(err, {} as unknown as Request, res as unknown as Response, next);
  return { res, next };
};

describe('authErrorHandler', () => {
  it.each([
    ['401', new UnauthorizedError('secret detail'), 401, 'Unauthorized'],
    ['403', new InsufficientScopeError(['admin'], 'secret detail'), 403, 'Forbidden'],
  ])('answers a %s with a generic body and the header', (_label, err, status, message) => {
    const { res, next } = run(err);

    expect(res.status).toHaveBeenCalledWith(status);
    expect(res.json).toHaveBeenCalledWith({ error: message });
    expect(res.set).toHaveBeenCalledWith('WWW-Authenticate', err.headers['WWW-Authenticate']);
    expect(next).not.toHaveBeenCalled();
  });

  it('sets no header when the error has none', () => {
    const err = new UnauthorizedError();
    err.headers = {} as typeof err.headers;

    const { res } = run(err);

    expect(res.set).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it.each([
    ['another error', new Error('boom'), false],
    ['an auth error after the response started', new UnauthorizedError(), true],
  ])('passes %s on', (_label, err, headersSent) => {
    const { res, next } = run(err, headersSent);

    expect(next).toHaveBeenCalledWith(err);
    expect(res.status).not.toHaveBeenCalled();
  });
});
