import { api } from "./api";
import type { VaultMetadata } from "../crypto/vault";
import type { KdfParams } from "../crypto/keyDerivation";

export interface EncryptedProfilePayload {
  id: string;
  vault_id: string;
  ciphertext: string;
  nonce: string;
  crypto_version: number;
  updated_at: string;
}

export interface EncryptedResumeSummary {
  id: string;
  vault_id: string;
  file_metadata: { mime_type?: string; crypto_version?: number };
  created_at: string;
}

export interface EncryptedResumeDetail extends EncryptedResumeSummary {
  ciphertext: string;
  nonce: string;
}

export async function getVaultMetadata(): Promise<VaultMetadata | null> {
  try {
    const { data } = await api.get<VaultMetadata>("/api/vault/metadata");
    return data;
  } catch (err: unknown) {
    if ((err as { response?: { status?: number } })?.response?.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function initializeVault(payload: {
  encrypted_dek: string;
  salt: string;
  kdf_params: KdfParams;
  nonce: string;
  crypto_version: number;
}): Promise<VaultMetadata> {
  const { data } = await api.post<VaultMetadata>("/api/vault/initialize", payload);
  return data;
}

export async function rotateVaultKey(payload: {
  encrypted_dek: string;
  salt: string;
  kdf_params: KdfParams;
  nonce: string;
  crypto_version: number;
}): Promise<VaultMetadata> {
  const { data } = await api.post<VaultMetadata>("/api/vault/rotate-key", payload);
  return data;
}

export async function getEncryptedProfile(): Promise<EncryptedProfilePayload | null> {
  try {
    const { data } = await api.get<EncryptedProfilePayload>("/api/vault/profile");
    return data;
  } catch (err: unknown) {
    if ((err as { response?: { status?: number } })?.response?.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function saveEncryptedProfile(ciphertext: string, nonce: string): Promise<EncryptedProfilePayload> {
  const { data } = await api.put<EncryptedProfilePayload>("/api/vault/profile", {
    ciphertext,
    nonce,
    crypto_version: 1,
  });
  return data;
}

export async function uploadEncryptedResume(
  ciphertext: string,
  nonce: string,
  mimeType: string
): Promise<EncryptedResumeSummary> {
  const { data } = await api.post<EncryptedResumeSummary>("/api/vault/resume", {
    ciphertext,
    nonce,
    file_metadata: { mime_type: mimeType, crypto_version: 1 },
  });
  return data;
}

export async function listEncryptedResumes(): Promise<EncryptedResumeSummary[]> {
  const { data } = await api.get<EncryptedResumeSummary[]>("/api/vault/resumes");
  return data;
}

export async function getEncryptedResume(id: string): Promise<EncryptedResumeDetail> {
  const { data } = await api.get<EncryptedResumeDetail>(`/api/vault/resume/${id}`);
  return data;
}

export async function deleteEncryptedResume(id: string): Promise<void> {
  await api.delete(`/api/vault/resume/${id}`);
}
