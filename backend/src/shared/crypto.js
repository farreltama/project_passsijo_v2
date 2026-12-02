/**
 * Small wrappers around Node's crypto module.
 */
import { createHash, randomBytes, randomUUID } from 'node:crypto';

/** SHA-256 of a text, as 64 lower-case hex characters. Used to store refresh tokens safely. */
export const sha256Hex = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

/** A random, URL-safe token with `bytes` bytes of randomness (32 bytes = 43 characters). */
export const randomToken = (bytes = 32) => randomBytes(bytes).toString('base64url');

/** A random UUID, for example for request ids and token ids. */
export const newUuid = () => randomUUID();
