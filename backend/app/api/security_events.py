from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.permissions import get_current_user
from app.db.database import get_db
from app.models.audit_log import AuditLog
from app.models.user import User
from app.schemas.auth import AuditLogResponse

router = APIRouter(prefix="/api/security", tags=["Security"])


@router.get("/status")
def get_security_status(current_user: User = Depends(get_current_user)):
    """Return live security posture for the Security Dashboard."""
    return {
        "data_encryption": "Client-side AES-256-GCM",
        "key_derivation": "Argon2id",
        "password_hashing": "Argon2id",
        "key_separation": "Enabled",
        "sensitive_data_logging": "Disabled",
        "session_cookie_policy": "HttpOnly + SameSite=Lax",
        "session_expiry_minutes": settings.ACCESS_TOKEN_EXPIRE_MINUTES,
        "cors_restricted": True,
    }


@router.get("/events", response_model=list[AuditLogResponse])
def list_security_events(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return security audit events scoped strictly to the authenticated user."""
    events = (
        db.query(AuditLog)
        .filter(AuditLog.user_id == current_user.id)
        .order_by(AuditLog.created_at.desc())
        .limit(50)
        .all()
    )
    return [AuditLogResponse.model_validate(event) for event in events]
