/** Pengganti expo-crypto di tes, memakai node:crypto. */
import { createHash, randomBytes, randomUUID as nodeUUID } from 'node:crypto';

export const CryptoDigestAlgorithm = { SHA256: 'SHA-256' };
export const getRandomBytesAsync = async (n) => new Uint8Array(randomBytes(n));
export const randomUUID = () => nodeUUID();
export const digest = async (_algorithm, bytes) => {
  const hash = createHash('sha256').update(bytes).digest();
  return hash.buffer.slice(hash.byteOffset, hash.byteOffset + hash.byteLength);
};
