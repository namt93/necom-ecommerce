import { z } from 'zod';

export const MAX_TEXT_LENGTH = 255;
export const MAX_AREA_LENGTH = 100;
const PHONE_PATTERN = /^0\d{9}$/;
const NO_CONTROL_CHARACTERS = /^\P{Cc}*$/u;

const text = (maxLength: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(maxLength)
    .regex(NO_CONTROL_CHARACTERS, 'Must not contain control characters');

const addressFields = {
  recipientName: text(MAX_TEXT_LENGTH),
  phone: z.string().trim().regex(PHONE_PATTERN, 'Must be 10 digits starting with 0'),
  addressLine: text(MAX_TEXT_LENGTH),
  ward: text(MAX_AREA_LENGTH),
  province: text(MAX_AREA_LENGTH),
};

export const addressListQuerySchema = z.strictObject({
  userId: z.string().min(1).max(MAX_TEXT_LENGTH),
});

export const addressParamsSchema = z.strictObject({ id: z.uuid() });

export const addressCreateSchema = z.strictObject({
  ...addressFields,
  isDefault: z.boolean().optional(),
});

export const addressUpdateSchema = z
  .strictObject({ ...addressFields, isDefault: z.literal(true) })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Send at least one field');

export type AddressCreateInput = z.infer<typeof addressCreateSchema>;

export type AddressUpdateInput = z.infer<typeof addressUpdateSchema>;
