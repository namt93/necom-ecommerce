import { generateKeyPairSync, type KeyObject, sign } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

export const AUDIENCE = 'https://api.necom.test';
const KEY_ID = 'test-key';
const KEY_BITS = 2048;
const HOUR_IN_SECONDS = 3600;

const newKeyPair = () => generateKeyPairSync('rsa', { modulusLength: KEY_BITS });
const encode = (value: object): string => Buffer.from(JSON.stringify(value)).toString('base64url');

export type AuthServer = {
  issuer: string;
  signToken: (claims?: Record<string, unknown>, key?: KeyObject) => string;
  foreignKey: KeyObject;
  close: () => Promise<void>;
};

export async function startAuthServer(): Promise<AuthServer> {
  const { publicKey, privateKey } = newKeyPair();
  let issuer = '';

  const server: Server = createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    if (req.url === '/.well-known/openid-configuration') {
      res.end(JSON.stringify({ issuer, jwks_uri: `${issuer}jwks` }));
      return;
    }
    const jwk = publicKey.export({ format: 'jwk' });
    res.end(JSON.stringify({ keys: [{ ...jwk, kid: KEY_ID, alg: 'RS256', use: 'sig' }] }));
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  issuer = `http://127.0.0.1:${port}/`;

  return {
    issuer,
    foreignKey: newKeyPair().privateKey,
    signToken: (claims = {}, key = privateKey) => {
      const now = Math.floor(Date.now() / 1000);
      const payload = {
        iss: issuer,
        aud: AUDIENCE,
        sub: 'auth0|user-1',
        iat: now,
        exp: now + HOUR_IN_SECONDS,
        ...claims,
      };
      const body = `${encode({ alg: 'RS256', typ: 'JWT', kid: KEY_ID })}.${encode(payload)}`;
      return `${body}.${sign('sha256', Buffer.from(body), key).toString('base64url')}`;
    },
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.closeAllConnections();
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}
