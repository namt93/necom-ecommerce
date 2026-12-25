import { config } from '../config.js';

const TIMEOUT_MS = 5000;
const MAX_TEXT_LENGTH = 255;

export type Auth0Profile = {
  email: string;
  name: string | null;
  picture: string | null;
};

const text = (value: unknown, maxLength?: number): string | null =>
  typeof value === 'string' &&
  value.trim() !== '' &&
  (maxLength === undefined || value.length <= maxLength)
    ? value
    : null;

function parseProfile(body: unknown): Auth0Profile | null {
  if (typeof body !== 'object' || body === null) return null;
  const email = text('email' in body ? body.email : undefined, MAX_TEXT_LENGTH);
  if (email === null) return null;
  return {
    email,
    name: text('name' in body ? body.name : undefined, MAX_TEXT_LENGTH),
    picture: text('picture' in body ? body.picture : undefined),
  };
}

function logFailure(details: { reason: string; status?: number; errorName?: string }): void {
  console.error('auth0 userinfo failed', details);
}

export async function fetchAuth0Profile(accessToken: string): Promise<Auth0Profile | null> {
  let response: Response;
  try {
    response = await fetch(new URL('userinfo', config.auth0.issuerBaseUrl), {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    logFailure({
      reason: 'request-failed',
      errorName: error instanceof Error ? error.name : 'unknown',
    });
    return null;
  }
  if (!response.ok) {
    logFailure({ reason: 'http-status', status: response.status });
    return null;
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    logFailure({ reason: 'invalid-body' });
    return null;
  }
  const profile = parseProfile(body);
  if (profile === null) logFailure({ reason: 'no-valid-email' });
  return profile;
}
