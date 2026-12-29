"""Groq AI provider client (OpenAI-compatible REST API).

The API key lives only in backend settings / environment variables and is
never returned by API endpoints or included in error messages.
"""

import httpx
from app.core.config import settings
from app.schemas.ai import AIChatResponse, AIModelInfo


class GroqProviderError(Exception):
    def __init__(self, message: str, status_code: int | None = None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class GroqNotConfiguredError(GroqProviderError):
    pass


class GroqRequestError(GroqProviderError):
    pass


def is_groq_configured() -> bool:
    return bool(settings.GROQ_API_KEY and settings.GROQ_API_KEY.strip())


def _api_url(path: str) -> str:
    return f"{settings.GROQ_BASE_URL.rstrip('/')}/{path.lstrip('/')}"


def _headers() -> dict[str, str]:
    return {
        "Authorization": f"Bearer {settings.GROQ_API_KEY.strip()}",
        "Content-Type": "application/json",
    }


def _error_detail(response: httpx.Response) -> str:
    try:
        body = response.json()
        if isinstance(body, dict):
            error = body.get("error")
            if isinstance(error, dict) and error.get("message"):
                return str(error["message"])[:300]
            if error:
                return str(error)[:300]
    except ValueError:
        pass
    return response.text.strip()[:300] or "Unknown error"


def _request_json(method: str, path: str, payload: dict | None = None) -> dict:
    if not is_groq_configured():
        raise GroqNotConfiguredError(
            "Groq is not configured. Set GROQ_API_KEY in your environment."
        )

    try:
        with httpx.Client(timeout=settings.GROQ_TIMEOUT_SECONDS) as client:
            response = client.request(
                method,
                _api_url(path),
                headers=_headers(),
                json=payload,
            )
    except httpx.TimeoutException as exc:
        raise GroqRequestError("Groq API request timed out.") from exc
    except httpx.HTTPError as exc:
        raise GroqRequestError("Unable to reach the Groq API.") from exc

    if response.status_code >= 400:
        detail = _error_detail(response)
        if response.status_code in (401, 403):
            detail = "Invalid or unauthorized Groq API key."
        raise GroqRequestError(
            f"Groq API error ({response.status_code}): {detail}",
            status_code=response.status_code,
        )

    try:
        body = response.json()
    except ValueError as exc:
        raise GroqRequestError("Groq API returned a non-JSON response.") from exc
    if not isinstance(body, dict):
        raise GroqRequestError("Groq API returned an unexpected response shape.")
    return body


def list_groq_models() -> list[AIModelInfo]:
    """Return the models available to the configured Groq API key."""
    body = _request_json("GET", "/models")
    raw_models = body.get("data", [])
    if not isinstance(raw_models, list):
        raise GroqRequestError("Groq API returned an unexpected model list.")

    models: list[AIModelInfo] = []
    for raw in raw_models:
        if not isinstance(raw, dict) or not raw.get("id"):
            continue
        models.append(AIModelInfo.model_validate(raw))

    models.sort(key=lambda model: model.id)
    return models


def chat_with_groq(
    messages: list[dict[str, str]],
    model: str | None = None,
    temperature: float = 0.2,
    max_tokens: int | None = None,
) -> AIChatResponse:
    """Run a chat completion through Groq's OpenAI-compatible endpoint."""
    selected_model = (model or settings.GROQ_MODEL).strip()
    payload: dict = {
        "model": selected_model,
        "messages": messages,
        "temperature": temperature,
    }
    if max_tokens is not None:
        payload["max_tokens"] = max_tokens

    body = _request_json("POST", "/chat/completions", payload)
    choices = body.get("choices")
    if not isinstance(choices, list) or not choices:
        raise GroqRequestError("Groq API returned no completion choices.")

    first = choices[0] if isinstance(choices[0], dict) else {}
    message = first.get("message") if isinstance(first.get("message"), dict) else {}
    content = message.get("content")
    usage = body.get("usage")

    return AIChatResponse(
        provider="groq",
        model=str(body.get("model") or selected_model),
        content=str(content or ""),
        finish_reason=first.get("finish_reason"),
        usage=usage if isinstance(usage, dict) else None,
    )
