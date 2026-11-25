import { z } from 'zod';

const MAX_PRICE = 1_000_000_000;
const MAX_OPTION_ID = 2_147_483_647;
const MAX_OPTIONS = 20;

const integerParam = (message: string) =>
  z.string().regex(/^\d+$/, message).transform(Number).pipe(z.int());

const priceParam = integerParam('Must be an integer of 0 or more').pipe(
  z.number().max(MAX_PRICE),
);

export const optionsParam = z
  .string()
  .regex(
    /^[1-9]\d*(,[1-9]\d*)*$/,
    'Must be a comma-separated list of positive integers',
  )
  .transform((value) => [...new Set(value.split(',').map(Number))])
  .pipe(z.array(z.number().max(MAX_OPTION_ID)).max(MAX_OPTIONS));

const trueParam = z.literal('true').transform(() => true);

export const productsListQuerySchema = z
  .strictObject({
    limit: integerParam('Must be an integer')
      .pipe(z.number().min(1).max(100))
      .default(20),
    offset: integerParam('Must be an integer of 0 or more').default(0),
    categoryId: z.uuid().optional(),
    search: z.string().trim().min(1).max(100).optional(),
    minPrice: priceParam.optional(),
    maxPrice: priceParam.optional(),
    options: optionsParam.optional(),
    onSale: trueParam.optional(),
    orderBy: z.enum(['createdAt', 'name']).default('createdAt'),
    sort: z.enum(['asc', 'desc']).default('desc'),
  })
  .refine(
    ({ minPrice, maxPrice }) =>
      minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
    {
      path: ['maxPrice'],
      message: 'Must be greater than or equal to minPrice',
    },
  );

export type ProductsListQuery = z.infer<typeof productsListQuerySchema>;
