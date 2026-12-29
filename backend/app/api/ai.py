from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.permissions import get_current_user, record_audit_event
from app.db.database import get_db
from app.models.user import User
from app.schemas.ai import (
    AIChatRequest,
    AIChatResponse,
    AIModelInfo,
    AIProviderStatus,
)
from app.services.groq_provider import (
    GroqNotConfiguredError,
    GroqProviderError,
    chat_with_groq,
    is_groq_configured,
    list_groq_models,
)

router = APIRouter(prefix="/api/ai", tags=["AI Provider"])


def _provider_http_error(exc: GroqProviderError) -> HTTPException:
    if isinstance(exc, GroqNotConfiguredError):
        return HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=exc.message,
        )
    return HTTPException(
        status_code=status.HTTP_502_BAD_GATEWAY,
        detail=exc.message,
    )


@router.get("/status", response_model=AIProviderStatus)
def ai_provider_status(current_user: User = Depends(get_current_user)):
    """Report the configured AI provider without exposing any credentials."""
    return AIProviderStatus(
        provider="groq",
        configured=is_groq_configured(),
        default_model=settings.GROQ_MODEL,
        base_url=settings.GROQ_BASE_URL,
    )


@router.get("/models", response_model=list[AIModelInfo])
def list_ai_models(current_user: User = Depends(get_current_user)):
    """List models available to the configured Groq API key."""
    try:
        return list_groq_models()
    except GroqProviderError as exc:
        raise _provider_http_error(exc) from exc


@router.post("/chat", response_model=AIChatResponse)
def ai_chat(
    payload: AIChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Send a chat completion request through the Groq provider.

    Only send redacted or non-sensitive content to external AI providers.
    """
    try:
        result = chat_with_groq(
            messages=[message.model_dump() for message in payload.messages],
            model=payload.model,
            temperature=payload.temperature,
            max_tokens=payload.max_tokens,
        )
    except GroqProviderError as exc:
        raise _provider_http_error(exc) from exc

    record_audit_event(
        db,
        "AI_CHAT_COMPLETED",
        user_id=current_user.id,
        metadata={"provider": "groq", "model": result.model},
    )
    return result
