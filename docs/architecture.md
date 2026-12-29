# ApplyShield System Architecture

## Components
1. **React + TypeScript Frontend (`frontend/`)**:
   - Handles authentication, client-side Argon2id KDF + AES-256-GCM vault operations, local PDF text extraction & PII redaction, job analysis UI, and application tracking.
2. **FastAPI Backend (`backend/`)**:
   - Manages Argon2id account authentication, HTTP-only session cookies, ciphertext-only vault storage, job extraction (with SSRF protection), TF-IDF resume matching, and profile-grounded answer drafting.
3. **PostgreSQL Database (`infrastructure/docker-compose.yml`)**:
   - Stores account metadata, encrypted vault/profile/resume blobs, jobs, applications, and non-sensitive security audit logs.
4. **Chrome Extension MV3 (`extension/`)**:
   - Runs locally in the user's browser, decrypts only needed profile fields in memory when unlocked, detects form fields on supported portals, previews mappings, and fills only user-approved fields. Users always review and click Submit manually.
