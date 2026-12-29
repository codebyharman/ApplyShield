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


def test_resume_match_returns_evidence_and_missing_skills():
    client = TestClient(app)
    _register(client, "matcher@example.com")

    res = client.post(
        "/api/jobs/match",
        json={
            "job_description": "Looking for an AI Engineer skilled in Python, FastAPI, SQL, and Docker.",
            "required_skills": ["Python", "FastAPI", "SQL", "Docker"],
            "resume_text": (
                "Built privacy-first REST APIs using Python and FastAPI.\n"
                "Designed relational schemas in SQL for high-throughput services."
            ),
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["overall_score"] > 50.0
    assert "Docker" in data["missing_skills"]
    matched = {item["skill"]: item for item in data["matched_skills"]}
    assert matched["Python"]["matched"] is True
    assert matched["Python"]["evidence"] is not None
    assert matched["Docker"]["matched"] is False


def test_match_against_saved_job_isolated_per_user():
    client_a = TestClient(app)
    client_b = TestClient(app)
    _register(client_a, "match_a@example.com")
    _register(client_b, "match_b@example.com")

    save_res = client_a.post(
        "/api/jobs",
        json={
            "job_url": "https://careers.example.com/ml-eng",
            "job_title": "ML Engineer",
            "job_description": "ML Engineer using Python, PyTorch, and SQL.",
            "required_skills": ["Python", "PyTorch", "SQL"],
            "application_questions": [],
        },
    )
    assert save_res.status_code == 201
    job_id = save_res.json()["id"]

    # User A can match against their saved job
    res_a = client_a.post(
        "/api/jobs/match",
        json={
            "job_id": job_id,
            "resume_text": "Trained deep learning models with Python and PyTorch.",
        },
    )
    assert res_a.status_code == 200
    assert "SQL" in res_a.json()["missing_skills"]

    # User B cannot match against User A's saved job
    res_b = client_b.post(
        "/api/jobs/match",
        json={
            "job_id": job_id,
            "resume_text": "Trained deep learning models with Python and PyTorch.",
        },
    )
    assert res_b.status_code == 404
