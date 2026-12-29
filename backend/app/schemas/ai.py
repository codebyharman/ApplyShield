from typing import Literal
from pydantic import BaseModel, Field


class AIModelInfo(BaseModel):
    id: str
    name: str | None = None
    owned_by: str | None = None
    active: bool = True
    context_window: int | None = None
    max_completion_tokens: int | None = None
    input_modalities: list[str] = Field(default_factory=list)
    output_modalities: list[str] = Field(default_factory=list)
    supported_features: list[str] = Field(default_factory=list)

    model_config = {"extra": "ignore"}


class AIProviderStatus(BaseModel):
    provider: str = "groq"
    configured: bool
    default_model: str
    base_url: str


class AIChatMessage(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str = Field(..., min_length=1, max_length=50000)


class AIChatRequest(BaseModel):
    messages: list[AIChatMessage] = Field(..., min_length=1, max_length=50)
    model: str | None = Field(default=None, max_length=200)
    temperature: float = Field(default=0.2, ge=0.0, le=2.0)
    max_tokens: int | None = Field(default=None, ge=1, le=32768)


class AIChatResponse(BaseModel):
    provider: str = "groq"
    model: str
    content: str
    finish_reason: str | None = None
    usage: dict | None = None
