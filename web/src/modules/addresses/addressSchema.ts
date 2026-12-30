import { boolean, object, string } from 'yup';
import { COPY } from '@/constants/copy';

const MAX_TEXT_LENGTH = 255;
const MAX_AREA_LENGTH = 100;
const PHONE_PATTERN = /^0\d{9}$/;
const NO_CONTROL_CHARACTERS = /^\P{Cc}*$/u;

const { form } = COPY.addresses;

const text = (maxLength: number) =>
  string()
    .trim()
    .required(form.required)
    .max(maxLength, form.tooLong(maxLength))
    .matches(NO_CONTROL_CHARACTERS, form.invalidCharacters);

export const addressSchema = object({
  recipientName: text(MAX_TEXT_LENGTH),
  phone: string()
    .transform((value: string) => value.replace(/\s/g, ''))
    .required(form.required)
    .matches(PHONE_PATTERN, form.invalidPhone),
  addressLine: text(MAX_TEXT_LENGTH),
  ward: text(MAX_AREA_LENGTH),
  province: text(MAX_AREA_LENGTH),
  isDefault: boolean().required(),
});
