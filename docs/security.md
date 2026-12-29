# ApplyShield Security & Encryption Architecture

## Zero-Knowledge Design
- **Account Password**: Hashed on the backend with **Argon2id** (`argon2-cffi`).
- **Vault Password**: Kept strictly on the client; never sent to the backend.
- **Key Hierarchy**:
  - **KEK (256-bit)**: Derived in the browser from the vault password via **Argon2id (WASM)**.
  - **DEK (256-bit)**: Randomly generated in the browser (`crypto.getRandomValues`), wrapped with the KEK using **AES-256-GCM**.
- **Data Encryption**: Profile JSON and resume files are encrypted in the browser using the DEK with **AES-256-GCM** (unique 96-bit nonce per operation, 128-bit auth tag, AAD binding object ID and user ownership).
- **Storage**: PostgreSQL stores only ciphertext, nonces, salts, and KDF parameters—never plaintext PII or raw keys.
