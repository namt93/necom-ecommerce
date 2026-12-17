const assetBase: string = import.meta.env.VITE_ASSET_BASE ?? '';
const auth0Domain: string = import.meta.env.VITE_AUTH0_DOMAIN ?? '';
const auth0ClientId: string = import.meta.env.VITE_AUTH0_CLIENT_ID ?? '';
const auth0Audience: string = import.meta.env.VITE_AUTH0_AUDIENCE ?? '';

export const config = {
  assetBase: assetBase.replace(/\/+$/, ''),
  auth0: {
    domain: auth0Domain,
    clientId: auth0ClientId,
    audience: auth0Audience,
  },
};
