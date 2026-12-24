import { z } from 'zod';
import { SLUG_PATTERN } from '../../../utils/slugify.js';

export const MAX_SLUG_LENGTH = 255;

export const productSlugParamsSchema = z.strictObject({
  slug: z
    .string()
    .max(MAX_SLUG_LENGTH)
    .regex(SLUG_PATTERN, 'Must be lowercase words joined by hyphens'),
});

export type ProductSlugParams = z.infer<typeof productSlugParamsSchema>;
