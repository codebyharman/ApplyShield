from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from app.api.ai import router as ai_router
from app.api.account import router as account_router
from app.api.applications import router as applications_router
from app.api.auth import router as auth_router
from app.api.jobs import router as jobs_router
from app.api.security_events import router as security_router
from app.api.vault import router as vault_router
from app.core.config import settings
from app.db.database import Base, check_db_connection, engine
import app.models  # noqa: F401 - ensures models are registered on Base.metadata


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if check_db_connection() == "connected":
        Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    description="Privacy-first AI Job Application Platform",
    version="0.2.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_ORIGIN],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    if request.url.path.startswith(("/api/vault", "/api/auth", "/api/security", "/api/ai")):
        response.headers["Cache-Control"] = "no-store"
    return response

app.include_router(auth_router)
app.include_router(security_router)
app.include_router(vault_router)
app.include_router(jobs_router)
app.include_router(applications_router)
app.include_router(account_router)
app.include_router(ai_router)


@app.get("/")
def home():
    return {
        "project": "ApplyShield",
        "status": "running",
        "encryption": "client-side AES-256-GCM + Argon2id (zero-knowledge architecture)",
    }


@app.get("/health")
def health():
    db_status = check_db_connection()
    return {
        "status": "healthy",
        "database": db_status,
    }
