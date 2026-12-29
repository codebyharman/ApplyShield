const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function generateDEKBytes(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(32));
}

export async function importDEK(rawBytes: Uint8Array): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new Uint8Array(rawBytes).buffer,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptBytes(
  plaintext: Uint8Array,
  key: CryptoKey,
  aadText: string
): Promise<{ ciphertext: Uint8Array; nonce: Uint8Array }> {
  const nonce = crypto.getRandomValues(new Uint8Array(12)); // 96-bit unique nonce
  const aad = textEncoder.encode(aadText);

  const encryptedBuffer = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv: new Uint8Array(nonce).buffer,
      additionalData: new Uint8Array(aad).buffer,
      tagLength: 128,
    },
    key,
    new Uint8Array(plaintext).buffer
  );

  return {
    ciphertext: new Uint8Array(encryptedBuffer),
    nonce,
  };
}

export async function decryptBytes(
  ciphertext: Uint8Array,
  nonce: Uint8Array,
  key: CryptoKey,
  aadText: string
): Promise<Uint8Array> {
  const aad = textEncoder.encode(aadText);

  const decryptedBuffer = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: new Uint8Array(nonce).buffer,
      additionalData: new Uint8Array(aad).buffer,
      tagLength: 128,
    },
    key,
    new Uint8Array(ciphertext).buffer
  );

  return new Uint8Array(decryptedBuffer);
}

export async function encryptJSON(
  data: unknown,
  dek: CryptoKey,
  aadText: string
): Promise<{ ciphertextB64: string; nonceB64: string }> {
  const plaintext = textEncoder.encode(JSON.stringify(data));
  const { ciphertext, nonce } = await encryptBytes(plaintext, dek, aadText);
  return {
    ciphertextB64: toBase64(ciphertext),
    nonceB64: toBase64(nonce),
  };
}

export async function decryptJSON<T>(
  ciphertextB64: string,
  nonceB64: string,
  dek: CryptoKey,
  aadText: string
): Promise<T> {
  const plaintext = await decryptBytes(
    fromBase64(ciphertextB64),
    fromBase64(nonceB64),
    dek,
    aadText
  );
  return JSON.parse(textDecoder.decode(plaintext)) as T;
}
