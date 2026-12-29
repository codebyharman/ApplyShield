# ApplyShield Database Schema

All primary keys use UUIDs (`sqlalchemy.Uuid`). Personal profile data and resumes are stored strictly as AES-256-GCM ciphertext (`BYTEA` / `LargeBinary`).

| Table | Purpose |
| :--- | :--- |
| `users` | Account email, Argon2id `password_hash`, `is_active`, `created_at` |
| `user_sessions` | SHA-256 `token_hash`, `expires_at`, `revoked` |
| `encrypted_vaults` | `encrypted_dek`, `salt`, `kdf_params`, `nonce`, `crypto_version` |
| `encrypted_profiles` | Encrypted profile JSON `ciphertext`, `nonce`, `crypto_version` |
| `encrypted_resumes` | Encrypted resume `ciphertext`, `nonce`, minimal `file_metadata` |
| `jobs` | `job_url`, `company`, `job_title`, `location`, `experience`, `education`, `required_skills`, `application_questions` |
| `applications` | `user_id`, `job_id` (unique pair), `status`, `confirmation_ref`, `submitted_at` |
| `application_events` | Status transition history (`Draft`, `Applied`, `Interview`, `Offer`, `Rejected`) |
| `audit_logs` | Non-sensitive security events (`event_type`, `event_metadata`, `created_at`) |
