from datetime import datetime, timezone
from fastapi import Cookie, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.security import SESSION_COOKIE_NAME, hash_session_token
from app.db.database import get_db
from app.models.audit_log import AuditLog
from app.models.user import User, UserSession


def record_audit_event(
    db: Session,
    event_type: str,
    user_id=None,
    metadata: dict | None = None,
) -> None:
    """Record a non-sensitive security audit event."""
    log = AuditLog(
        user_id=user_id,
        event_type=event_type,
        event_metadata=metadata or {},
    )
    db.add(log)
    db.commit()


def get_current_user(
    session_token: str | None = Cookie(default=None, alias=SESSION_COOKIE_NAME),
    db: Session = Depends(get_db),
) -> User:
    """Authenticate the current user from the HTTP-only session cookie."""
    if not session_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    token_digest = hash_session_token(session_token)
    session_record = (
        db.query(UserSession)
        .filter(UserSession.token_hash == token_digest)
        .first()
    )

    if not session_record or session_record.revoked:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or revoked session",
        )

    expires_at = session_record.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if expires_at <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired",
        )

    user = db.query(User).filter(User.id == session_record.user_id).first()
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account inactive or not found",
        )

    return user
