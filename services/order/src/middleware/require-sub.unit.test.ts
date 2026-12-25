import type { Request } from 'express';
import { UnauthorizedError } from 'express-oauth2-jwt-bearer';

import { requireSub } from './require-sub.js';

const requestWith = (auth?: { payload: Record<string, unknown> }) =>
  ({ auth }) as unknown as Request;

describe('requireSub', () => {
  it('returns the sub of the verified token', () => {
    expect(requireSub(requestWith({ payload: { sub: 'auth0|user-1' } }))).toBe('auth0|user-1');
  });

  it.each([
    ['there is no verified token', undefined],
    ['the token has no sub', { payload: {} }],
    ['the sub is empty', { payload: { sub: '' } }],
    ['the sub is not a string', { payload: { sub: 42 } }],
  ])('throws unauthorized when %s', (_label, auth) => {
    expect(() => requireSub(requestWith(auth))).toThrow(UnauthorizedError);
  });
});
