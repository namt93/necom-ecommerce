import { auth } from 'express-oauth2-jwt-bearer';
import { config } from '../config.js';

export const verifyToken = auth({
  issuerBaseURL: config.auth0.issuerBaseUrl,
  audience: config.auth0.audience,
  tokenSigningAlg: 'RS256',
});
