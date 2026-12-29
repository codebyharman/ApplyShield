# ApplyShield API Documentation

Interactive Swagger UI is available at `http://127.0.0.1:8000/docs` when the backend is running.

## Authentication (`/api/auth`)
- `POST /api/auth/register` — Register user (Argon2id hash) and set HTTP-only session cookie
- `POST /api/auth/login` — Authenticate user and set HTTP-only session cookie
- `POST /api/auth/logout` — Revoke server-side session and clear cookie
- `GET /api/auth/me` — Return current authenticated user

## Encrypted Vault (`/api/vault`)
- `GET /api/vault/metadata` — Retrieve KDF parameters, salt, wrapped DEK, and nonce
- `POST /api/vault/initialize` — Store client-generated wrapped DEK and KDF metadata
- `PUT /api/vault/profile` — Save encrypted profile ciphertext + 12-byte nonce
- `GET /api/vault/profile` — Retrieve encrypted profile ciphertext + nonce
- `POST /api/vault/resume` — Upload encrypted resume ciphertext + nonce
- `GET /api/vault/resumes` — List encrypted resumes (metadata only)
- `GET /api/vault/resume/{id}` — Retrieve encrypted resume ciphertext + nonce
- `DELETE /api/vault/resume/{id}` — Delete encrypted resume

## Job Analyzer, Matching & Answers (`/api/jobs`)
- `POST /api/jobs/analyze` — Extract structured requirements from a public job URL (SSRF-guarded) or pasted text
- `POST /api/jobs/match` — Score redacted resume text against job requirements
- `POST /api/jobs/generate-answer` — Draft profile-grounded answer (blocks restricted compliance/salary questions)
- `POST /api/jobs` / `GET /api/jobs` / `GET /api/jobs/{id}` / `DELETE /api/jobs/{id}` — Manage saved jobs

## Application Tracker (`/api/applications`)
- `POST /api/applications` — Record application (enforces duplicate detection -> `409`)
- `GET /api/applications` — List tracked applications
- `PATCH /api/applications/{id}` — Update status (`Draft`, `Applied`, `Interview`, `Offer`, `Rejected`)
- `GET /api/applications/analytics` — Summary counts and `applied_today`
- `DELETE /api/applications/{id}` — Delete tracked application

## AI Provider — Groq (`/api/ai`)
Configured via `GROQ_API_KEY`, `GROQ_BASE_URL`, `GROQ_MODEL`, and `GROQ_TIMEOUT_SECONDS` in the root `.env` (never committed). The API key is never returned by these endpoints.
- `GET /api/ai/status` — Report provider, default model, and whether `GROQ_API_KEY` is configured
- `GET /api/ai/models` — List models available to the configured Groq API key
- `POST /api/ai/chat` — Chat completion via Groq's OpenAI-compatible endpoint (`messages`, optional `model`, `temperature`, `max_tokens`)

> Privacy note: `/api/ai/chat` sends prompt content to Groq's external API. Only send redacted or non-sensitive text—never decrypted vault data or raw PII.

## Security Center (`/api/security`)
- `GET /api/security/status` — Live encryption, KDF, session, and logging posture
- `GET /api/security/events` — Per-user non-sensitive security audit log
