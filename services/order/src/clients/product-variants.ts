import type { components } from '@ecommerce/api-types/openapi';
import { z } from 'zod';
import { config } from '../config.js';

const TIMEOUT_MS = 5000;

export type VariantSummary = components['schemas']['VariantSummary'];

const responseSchema = z.object({
  items: z.array(
    z.object({
      id: z.uuid(),
      productSlug: z.string(),
      productName: z.string(),
      name: z.string(),
      sku: z.string(),
      price: z.int().min(0),
      salePrice: z.int().min(0).nullable(),
      inStock: z.boolean(),
      imagePath: z.string().nullable(),
    })
  ),
});

function logFailure(details: { reason: string; status?: number; errorName?: string }): void {
  console.error('product variant lookup failed', details);
}

export async function fetchVariants(ids: string[]): Promise<VariantSummary[] | null> {
  let response: Response;
  try {
    response = await fetch(new URL('api/products/variants/lookup', config.productServiceUrl), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids }),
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
  const parsed = responseSchema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) {
    logFailure({ reason: 'invalid-body' });
    return null;
  }
  return parsed.data.items;
}
