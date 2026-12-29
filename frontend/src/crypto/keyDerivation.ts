import { argon2id } from "hash-wasm";

export interface KdfParams {
  algorithm: "argon2id";
  time_cost: number;
  memory_cost: number;
  parallelism: number;
  hash_len: number;
}

export const DEFAULT_KDF_PARAMS: KdfParams = {
  algorithm: "argon2id",
  time_cost: 3,
  memory_cost: 65536, // 64 MiB
  parallelism: 1,
  hash_len: 32,
};

export function generateSalt(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(16));
}

/**
 * Derive a non-extractable 256-bit AES-GCM Key Encryption Key (KEK)
 * from the user's vault password using Argon2id (WebAssembly).
 */
export async function deriveKEK(
  vaultPassword: string,
  salt: Uint8Array,
  params: KdfParams = DEFAULT_KDF_PARAMS
): Promise<CryptoKey> {
  const derivedBytes = await argon2id({
    password: vaultPassword,
    salt,
    iterations: params.time_cost,
    memorySize: params.memory_cost,
    parallelism: params.parallelism,
    hashLength: params.hash_len,
    outputType: "binary",
  });

  const kek = await crypto.subtle.importKey(
    "raw",
    new Uint8Array(derivedBytes).buffer,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );

  // Best-effort zeroization of raw derived bytes in JS memory
  derivedBytes.fill(0);
  return kek;
}
