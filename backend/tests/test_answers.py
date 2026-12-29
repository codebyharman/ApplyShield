import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.database import Base, get_db
from app.main import app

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


def test_restricted_questions_require_manual_input():
    client = TestClient(app)
    _register(client, "guard@example.com")

    for q in [
        "Are you legally authorized to work in the United States?",
        "What is your expected salary compensation?",
        "Will you require visa sponsorship?",
    ]:
        res = client.post(
            "/api/jobs/generate-answer",
            json={
                "question": q,
                "job_title": "AI Engineer",
                "company": "Example Corp",
                "job_description": "Build AI systems with Python and FastAPI.",
                "required_skills": ["Python", "FastAPI"],
                "profile_skills": ["Python", "FastAPI"],
            },
        )
        assert res.status_code == 200
        data = res.json()
        assert data["category"] == "restricted"
        assert data["requires_manual_input"] is True
        assert data["draft_answer"] == ""


def test_answer_grounded_only_in_user_profile_skills():
    client = TestClient(app)
    _register(client, "answer@example.com")

    res = client.post(
        "/api/jobs/generate-answer",
        json={
            "question": "Why should we hire you?",
            "job_title": "AI Engineer",
            "company": "Example Corp",
            "job_description": "Requires Python, FastAPI, Kubernetes, and Rust.",
            "required_skills": ["Python", "FastAPI", "Kubernetes", "Rust"],
            "profile_skills": ["Python", "FastAPI"],
            "education": "B.Tech CSE",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["category"] == "suitability"
    assert data["requires_manual_input"] is False
    assert data["grounded_skills"] == ["Python", "FastAPI"]
    assert "Kubernetes" not in data["draft_answer"]
    assert "Rust" not in data["draft_answer"]
    assert "Python" in data["draft_answer"]
