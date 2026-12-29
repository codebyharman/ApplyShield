import { decryptBytes, encryptBytes, fromBase64, toBase64 } from "./encryption";

export async function encryptFile(
  file: File,
  dek: CryptoKey,
  aadText: string
): Promise<{ ciphertextB64: string; nonceB64: string; mimeType: string }> {
  const arrayBuffer = await file.arrayBuffer();
  const { ciphertext, nonce } = await encryptBytes(new Uint8Array(arrayBuffer), dek, aadText);
  return {
    ciphertextB64: toBase64(ciphertext),
    nonceB64: toBase64(nonce),
    mimeType: file.type || "application/pdf",
  };
}

export async function decryptFile(
  ciphertextB64: string,
  nonceB64: string,
  dek: CryptoKey,
  aadText: string,
  mimeType: string
): Promise<Blob> {
  const plaintext = await decryptBytes(
    fromBase64(ciphertextB64),
    fromBase64(nonceB64),
    dek,
    aadText
  );
  return new Blob([new Uint8Array(plaintext).buffer], { type: mimeType || "application/pdf" });
}
