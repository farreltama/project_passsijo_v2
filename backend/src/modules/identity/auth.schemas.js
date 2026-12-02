/**
 * Request shapes for the sign-in routes.
 * All objects are `.strict()`: unknown fields (for example "role" or "status") are rejected, so a
 * client can never choose its own role.
 */
import { z } from 'zod';

const username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._]{3,50}$/, 'Use 3-50 characters: letters, numbers, dots or underscores.');

// The length rules for passwords are checked by the password service (they depend on config).
const password = z.string().min(1).max(200);

const clientType = z.enum(['WEB', 'MOBILE']).default('WEB');

export const registerBodySchema = z
  .object({
    username,
    password,
    email: z.email().trim().toLowerCase().max(400).optional(),
  })
  .strict();

export const loginBodySchema = z
  .object({
    username,
    password,
    clientType,
  })
  .strict();

// Web clients send nothing (the cookie carries the token). Mobile clients send the token here.
export const refreshBodySchema = z
  .object({
    refreshToken: z.string().min(20).max(200).optional(),
  })
  .strict();
