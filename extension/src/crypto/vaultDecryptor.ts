import { argon2id } from "hash-wasm";
import type { DecryptedProfile } from "../shared/types";

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export interface KdfParams {
  algorithm: "argon2id";
  time_cost: number;
  memory_cost: number;
  parallelism: number;
  hash_len: number;
}

export interface VaultMetadata {
  id: string;
  user_id: string;
  encrypted_dek: string;
  salt: string;
  kdf_params: KdfParams;
  nonce: string;
  crypto_version: number;
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function decryptAesGcm(
  ciphertext: Uint8Array,
  nonce: Uint8Array,
  key: CryptoKey,
  aadText: string
): Promise<Uint8Array> {
  const aad = textEncoder.encode(aadText);
  const plainBuf = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: new Uint8Array(nonce).buffer,
      additionalData: new Uint8Array(aad).buffer,
      tagLength: 128,
    },
    key,
    new Uint8Array(ciphertext).buffer
  );
  return new Uint8Array(plainBuf);
}

export async function unlockAndDecryptProfile(
  userId: string,
  vaultPassword: string,
  metadata: VaultMetadata,
  encryptedProfile: { ciphertext: string; nonce: string },
  accountEmail: string
): Promise<DecryptedProfile> {
  const salt = fromBase64(metadata.salt);
  const derivedBytes = await argon2id({
    password: vaultPassword,
    salt,
    iterations: metadata.kdf_params.time_cost,
    memorySize: metadata.kdf_params.memory_cost,
    parallelism: metadata.kdf_params.parallelism,
    hashLength: metadata.kdf_params.hash_len,
    outputType: "binary",
  });

  const kek = await crypto.subtle.importKey(
    "raw",
    new Uint8Array(derivedBytes).buffer,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );
  derivedBytes.fill(0);

  const rawDek = await decryptAesGcm(
    fromBase64(metadata.encrypted_dek),
    fromBase64(metadata.nonce),
    kek,
    `applyshield:vault:v1:${userId}`
  );

  const dek = await crypto.subtle.importKey(
    "raw",
    new Uint8Array(rawDek).buffer,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );
  rawDek.fill(0);

  const plainProfileBytes = await decryptAesGcm(
    fromBase64(encryptedProfile.ciphertext),
    fromBase64(encryptedProfile.nonce),
    dek,
    `applyshield:profile:v1:${userId}`
  );

  const parsed = JSON.parse(textDecoder.decode(plainProfileBytes)) as DecryptedProfile;
  return { ...parsed, email: parsed.email || accountEmail };
}
