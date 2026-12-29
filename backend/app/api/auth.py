from datetime import datetime, timezone
from fastapi import APIRouter, Cookie, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.permissions import get_current_user, record_audit_event
from app.core.rate_limit import rate_limit
from app.core.security import (
    SESSION_COOKIE_NAME,
    generate_session_token,
    hash_password,
    hash_session_token,
    needs_rehash,
    session_expiry,
    verify_password,
)
from app.db.database import get_db
from app.models.user import User, UserSession
from app.schemas.auth import (
    AuthMessageResponse,
    UserLoginRequest,
    UserRegisterRequest,
    UserResponse,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        secure=settings.APP_ENV == "production",
        samesite="lax",
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )


@router.post(
    "/register",
    response_model=AuthMessageResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit(10, 60))],
)
def register(payload: UserRegisterRequest, response: Response, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.flush()

    raw_token = generate_session_token()
    session_record = UserSession(
        user_id=user.id,
        token_hash=hash_session_token(raw_token),
        expires_at=session_expiry(),
    )
    db.add(session_record)
    db.commit()
    db.refresh(user)

    record_audit_event(db, "USER_REGISTERED", user_id=user.id, metadata={"method": "password"})
    _set_session_cookie(response, raw_token)

    return AuthMessageResponse(
        message="Account registered successfully",
        user=UserResponse.model_validate(user),
    )


@router.post(
    "/login",
    response_model=AuthMessageResponse,
    dependencies=[Depends(rate_limit(10, 60))],
)
def login(payload: UserLoginRequest, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        record_audit_event(
            db,
            "LOGIN_FAILED",
            user_id=user.id if user else None,
            metadata={"reason": "invalid_credentials"},
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is disabled",
        )

    if needs_rehash(user.password_hash):
        user.password_hash = hash_password(payload.password)

    raw_token = generate_session_token()
    session_record = UserSession(
        user_id=user.id,
        token_hash=hash_session_token(raw_token),
        expires_at=session_expiry(),
    )
    db.add(session_record)
    db.commit()

    record_audit_event(db, "LOGIN_SUCCESS", user_id=user.id, metadata={"method": "password"})
    _set_session_cookie(response, raw_token)

    return AuthMessageResponse(
        message="Login successful",
        user=UserResponse.model_validate(user),
    )


@router.post("/logout", response_model=AuthMessageResponse)
def logout(
    response: Response,
    session_token: str | None = Cookie(default=None, alias=SESSION_COOKIE_NAME),
    db: Session = Depends(get_db),
):
    if session_token:
        token_digest = hash_session_token(session_token)
        session_record = (
            db.query(UserSession)
            .filter(UserSession.token_hash == token_digest)
            .first()
        )
        if session_record and not session_record.revoked:
            session_record.revoked = True
            db.commit()
            record_audit_event(db, "LOGOUT", user_id=session_record.user_id)

    response.delete_cookie(key=SESSION_COOKIE_NAME, path="/")
    return AuthMessageResponse(message="Logged out successfully")


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return UserResponse.model_validate(current_user)


@router.get("/sessions")
def list_active_sessions(
    session_token: str | None = Cookie(default=None, alias=SESSION_COOKIE_NAME),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List active, non-expired sessions for the current user (without exposing tokens)."""
    current_digest = hash_session_token(session_token) if session_token else ""
    now = datetime.now(timezone.utc)
    sessions = (
        db.query(UserSession)
        .filter(UserSession.user_id == current_user.id, UserSession.revoked.is_(False))
        .order_by(UserSession.created_at.desc())
        .all()
    )
    active = []
    for s in sessions:
        exp = s.expires_at if s.expires_at.tzinfo else s.expires_at.replace(tzinfo=timezone.utc)
        if exp > now:
            active.append(
                {
                    "id": str(s.id),
                    "created_at": s.created_at.isoformat(),
                    "expires_at": exp.isoformat(),
                    "is_current": s.token_hash == current_digest,
                }
            )
    return active


@router.delete("/sessions")
def revoke_other_sessions(
    session_token: str | None = Cookie(default=None, alias=SESSION_COOKIE_NAME),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Revoke all sessions except the current one."""
    current_digest = hash_session_token(session_token) if session_token else ""
    sessions = (
        db.query(UserSession)
        .filter(
            UserSession.user_id == current_user.id,
            UserSession.revoked.is_(False),
            UserSession.token_hash != current_digest,
        )
        .all()
    )
    for s in sessions:
        s.revoked = True
    db.commit()
    record_audit_event(db, "SESSIONS_REVOKED", user_id=current_user.id, metadata={"count": len(sessions)})
    return {"revoked_count": len(sessions)}
