import {
  decryptBytes,
  encryptBytes,
  fromBase64,
  generateDEKBytes,
  importDEK,
  toBase64,
} from "./encryption";
import { DEFAULT_KDF_PARAMS, deriveKEK, generateSalt, type KdfParams } from "./keyDerivation";

export interface VaultMetadata {
  id: string;
  user_id: string;
  encrypted_dek: string;
  salt: string;
  kdf_params: KdfParams;
  nonce: string;
  crypto_version: number;
}

// Held strictly in memory; never persisted to localStorage, sessionStorage, or IndexedDB.
let activeDEK: CryptoKey | null = null;

export function isVaultUnlocked(): boolean {
  return activeDEK !== null;
}

export function lockVault(): void {
  activeDEK = null;
}

export function requireUnlockedDEK(): CryptoKey {
  if (!activeDEK) {
    throw new Error("Vault is locked. Unlock your vault first.");
  }
  return activeDEK;
}

export function vaultAad(userId: string): string {
  return `applyshield:vault:v1:${userId}`;
}

export function profileAad(userId: string): string {
  return `applyshield:profile:v1:${userId}`;
}

export function resumeAad(userId: string): string {
  return `applyshield:resume:v1:${userId}`;
}

/**
 * Generate a fresh DEK, derive KEK from vaultPassword, wrap DEK with KEK,
 * and keep the non-extractable DEK in memory.
 */
export async function createEncryptedVaultPayload(userId: string, vaultPassword: string) {
  const salt = generateSalt();
  const kdfParams = { ...DEFAULT_KDF_PARAMS };
  const kek = await deriveKEK(vaultPassword, salt, kdfParams);
  const rawDek = generateDEKBytes();

  const { ciphertext: encryptedDek, nonce } = await encryptBytes(rawDek, kek, vaultAad(userId));
  activeDEK = await importDEK(rawDek);
  rawDek.fill(0);

  return {
    encrypted_dek: toBase64(encryptedDek),
    salt: toBase64(salt),
    kdf_params: kdfParams,
    nonce: toBase64(nonce),
    crypto_version: 1,
  };
}

/**
 * Derive KEK from vaultPassword + server metadata and unwrap the DEK into memory.
 */
export async function unlockVaultWithPassword(
  userId: string,
  vaultPassword: string,
  metadata: VaultMetadata
): Promise<void> {
  const salt = fromBase64(metadata.salt);
  const encryptedDek = fromBase64(metadata.encrypted_dek);
  const nonce = fromBase64(metadata.nonce);

  const kek = await deriveKEK(vaultPassword, salt, metadata.kdf_params);
  const rawDek = await decryptBytes(encryptedDek, nonce, kek, vaultAad(userId));

  activeDEK = await importDEK(rawDek);
  rawDek.fill(0);
}
