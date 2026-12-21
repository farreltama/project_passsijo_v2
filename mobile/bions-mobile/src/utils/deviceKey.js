import * as Crypto from 'expo-crypto';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/**
 * base64url tanpa padding.
 *
 * @param {Uint8Array} bytes
 * @returns {string}
 */
export function toBase64Url(bytes) {
  let output = '';
  let buffer = 0;
  let bits = 0;
  for (const byte of bytes) {
    buffer = ((buffer << 8) | byte) & 0xffffff;
    bits += 8;
    while (bits >= 6) {
      bits -= 6;
      output += ALPHABET[(buffer >> bits) & 63];
    }
  }
  if (bits > 0) output += ALPHABET[(buffer << (6 - bits)) & 63];
  return output;
}

/**
 * Device key baru: 32 byte acak (43 karakter), dari implementasi native expo-crypto.
 * Tidak memakai Math.random. getRandomBytes (sinkron) sengaja tidak dipakai, karena di
 * development ia jatuh ke Math.random (dokumentasi expo-crypto).
 *
 * @returns {Promise<string>}
 */
export async function createDeviceKey() {
  const bytes = await Crypto.getRandomBytesAsync(32);
  return toBase64Url(bytes);
}
