import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.database import Base, get_db
from app.main import app
from app.schemas.ai import AIChatResponse, AIModelInfo
from app.services import groq_provider

SQLALCHEMY_TEST_URL = "sqlite:///:memory:"
test_engine = create_engine(
    SQLALCHEMY_TEST_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(autouse=True)
def setup_test_db():
    Base.metadata.create_all(bind=test_engine)
    app.dependency_overrides[get_db] = override_get_db
    yield
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=test_engine)


def _register(client: TestClient, email: str) -> None:
    res = client.post(
        "/api/auth/register",
        json={"email": email, "password": "StrongPassword!123"},
    )
    assert res.status_code == 201


def test_ai_status_does_not_expose_api_key():
    client = TestClient(app)
    _register(client, "ai-status@example.com")

    res = client.get("/api/ai/status")
    assert res.status_code == 200
    data = res.json()
    assert data["provider"] == "groq"
    assert "api_key" not in data
    assert "sk-" not in res.text.lower()


def test_ai_models_returns_provider_models(monkeypatch):
    client = TestClient(app)
    _register(client, "ai-models@example.com")

    monkeypatch.setattr(
        "app.api.ai.list_groq_models",
        lambda: [
            AIModelInfo(
                id="openai/gpt-oss-120b",
                name="GPT OSS 120B",
                owned_by="OpenAI",
                context_window=131072,
                supported_features=["tools", "json_mode"],
            )
        ],
    )

    res = client.get("/api/ai/models")
    assert res.status_code == 200
    assert res.json()[0]["id"] == "openai/gpt-oss-120b"
    assert res.json()[0]["context_window"] == 131072


def test_ai_models_returns_503_when_not_configured(monkeypatch):
    client = TestClient(app)
    _register(client, "ai-unconfigured@example.com")

    def _raise():
        raise groq_provider.GroqNotConfiguredError("Groq is not configured.")

    monkeypatch.setattr("app.api.ai.list_groq_models", _raise)

    res = client.get("/api/ai/models")
    assert res.status_code == 503


def test_ai_chat_returns_completion(monkeypatch):
    client = TestClient(app)
    _register(client, "ai-chat@example.com")
    captured = {}

    def fake_chat(messages, model=None, temperature=0.2, max_tokens=None):
        captured["messages"] = messages
        captured["model"] = model
        return AIChatResponse(
            provider="groq",
            model=model or "openai/gpt-oss-120b",
            content="Hello from Groq",
            finish_reason="stop",
            usage={"total_tokens": 12},
        )

    monkeypatch.setattr("app.api.ai.chat_with_groq", fake_chat)

    res = client.post(
        "/api/ai/chat",
        json={
            "messages": [{"role": "user", "content": "Say hello"}],
            "model": "openai/gpt-oss-20b",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["content"] == "Hello from Groq"
    assert data["model"] == "openai/gpt-oss-20b"
    assert captured["messages"] == [{"role": "user", "content": "Say hello"}]


def test_list_groq_models_parses_response(monkeypatch):
    class FakeResponse:
        status_code = 200

        def json(self):
            return {
                "data": [
                    {"id": "z-model", "owned_by": "Test", "active": True},
                    {
                        "id": "a-model",
                        "name": "A Model",
                        "context_window": 131072,
                        "supported_features": ["json_mode"],
                    },
                ]
            }

    class FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def request(self, method, url, headers=None, json=None):
            assert method == "GET"
            assert url.endswith("/models")
            assert headers["Authorization"].startswith("Bearer ")
            return FakeResponse()

    monkeypatch.setattr(groq_provider.httpx, "Client", FakeClient)

    models = groq_provider.list_groq_models()
    assert [model.id for model in models] == ["a-model", "z-model"]
    assert models[0].context_window == 131072
