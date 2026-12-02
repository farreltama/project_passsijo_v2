/**
 * The fingerprint of a request, used to recognise "the same request sent again".
 *
 * JSON from clients can list keys in any order ({"a":1,"b":2} vs {"b":2,"a":1}). We sort keys
 * before hashing, so the same intent always gives the same SHA-256, and any real change (another
 * price, quantity or account) gives a different one.
 */
import { sha256Hex } from '../../shared/crypto.js';

/** JSON.stringify with object keys sorted at every level. Arrays keep their order. */
export function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const keys = Object.keys(value).filter((key) => value[key] !== undefined).sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
}

/**
 * @param {object} request what makes the intent unique: operation, route, account, run and body
 * @returns {string} 64 hex characters
 */
export const hashRequest = (request) => sha256Hex(stableStringify({ apiVersion: 'v1', ...request }));
