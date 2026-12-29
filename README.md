# ApplyShield — Privacy-First AI Job Application Automation

ApplyShield is a full-stack, zero-knowledge job application assistant that analyzes job descriptions, matches resumes locally, drafts profile-grounded answers, tracks applications, and autofills supported forms via a Chrome Extension—while keeping personal data encrypted client-side.

## Architecture
- **`frontend/`**: React + TypeScript + Vite (`src/crypto/` Argon2id WASM + Web Crypto AES-256-GCM)
- **`backend/`**: Python 3.13 + FastAPI + SQLAlchemy + PostgreSQL + Scikit-learn
- **`extension/`**: Chrome Extension Manifest V3 (`extension/dist/`)
- **`infrastructure/`**: Docker Compose (`postgres`, `backend`, `frontend`, `nginx`)
- **`.github/workflows/ci.yml`**: Automated CI for backend tests, frontend build, and extension build

## Quick Start (Local Development)
1. Start PostgreSQL via Docker:
   ```powershell
   docker compose -f infrastructure/docker-compose.yml up -d postgres
   ```
2. Start Backend:
   ```powershell
   cd backend
   .\venv\Scripts\Activate.ps1
   uvicorn app.main:app --reload
   ```
3. Start Frontend:
   ```powershell
   cd frontend
   npm run dev
   ```
4. Load Chrome Extension:
   - Build `extension/`: `cd extension && npm run build`
   - Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `extension/dist`.

## Full-Stack Docker Deployment
```powershell
docker compose -f infrastructure/docker-compose.yml up --build -d
```

## Documentation
- [Architecture](docs/architecture.md)
- [Security & Encryption](docs/security.md)
- [Database Schema](docs/database-schema.md)
- [API Documentation](docs/api-documentation.md)
