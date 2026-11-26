import { z } from 'zod';

export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;
export const MAX_PRICE = 1_000_000_000;
export const MAX_OPTION_ID = 2_147_483_647;
export const MAX_OPTIONS = 20;

export const categoryIdSchema = z.uuid();
export const searchTermSchema = z.string().trim().min(1).max(100);
export const orderBySchema = z.enum(['createdAt', 'name']).default('createdAt');
export const sortSchema = z.enum(['asc', 'desc']).default('desc');
