import dotenv from 'dotenv';
import env from 'env-var';

dotenv.config({ quiet: true });

export const config = {
  port: env.get('PORT').default(3011).asPortNumber(),
  productServiceUrl: env.get('PRODUCT_SERVICE_URL').default('http://localhost:3012').asUrlString(),
  db: {
    host: env.get('DB_HOST').required().asString(),
    port: env.get('DB_PORT').required().asPortNumber(),
    name: env.get('DB_NAME').required().asString(),
    user: env.get('DB_USER').required().asString(),
    password: env.get('DB_PASSWORD').required().asString(),
  },
  auth0: {
    issuerBaseUrl: env.get('AUTH0_ISSUER_BASE_URL').required().asUrlString(),
    audience: env.get('AUTH0_AUDIENCE').required().asString(),
  },
};
