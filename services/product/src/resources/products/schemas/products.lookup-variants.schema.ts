import { z } from 'zod';

export const MAX_VARIANT_IDS = 50;

export const lookupVariantsBodySchema = z.strictObject({
  ids: z.array(z.uuid()).min(1).max(MAX_VARIANT_IDS),
});

export const lookupVariantsQuerySchema = z.strictObject({});
