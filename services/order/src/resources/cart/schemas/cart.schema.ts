import { z } from 'zod';

export const MAX_QUANTITY = 99;

const quantity = z.int().min(1).max(MAX_QUANTITY);

export const cartItemCreateSchema = z.strictObject({ variantId: z.uuid(), quantity });

export const cartItemUpdateSchema = z.strictObject({ quantity });

export const cartItemParamsSchema = z.strictObject({ id: z.uuid() });

export type CartItemCreateInput = z.infer<typeof cartItemCreateSchema>;
