import type { Request, Response } from 'express';
import { lookupVariants } from '../services/products.lookup-variants.service.js';
import {
  lookupVariantsBodySchema,
  lookupVariantsQuerySchema,
} from '../schemas/products.lookup-variants.schema.js';
import { sendInvalidInput } from './invalid-input.js';

export async function lookupVariantsHandler(req: Request, res: Response): Promise<void> {
  const query = lookupVariantsQuerySchema.safeParse(req.query);

  if (!query.success) {
    sendInvalidInput(res, query.error, 'Invalid query parameters');
    return;
  }

  const body = lookupVariantsBodySchema.safeParse(req.body);

  if (!body.success) {
    sendInvalidInput(res, body.error, 'Invalid request body');
    return;
  }

  res.json(await lookupVariants(body.data.ids));
}
