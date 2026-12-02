/**
 * Zod pieces shared by several modules.
 */
import { z } from 'zod';

/**
 * A positive id in the URL, for example "/accounts/1001". Converted to a number.
 * Ids larger than JavaScript's safe integer range are rejected instead of rounded.
 */
export const idParam = z
  .string()
  .regex(/^[1-9]\d{0,15}$/, 'Must be a positive whole number.')
  .transform(Number)
  .refine(Number.isSafeInteger, 'Number is too large.');
