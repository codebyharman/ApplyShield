import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.database import Base, get_db
from app.main import app
from app.services.job_extractor import extract_from_html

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


def test_extract_from_html_parses_fields():
    html = """
    <html>
      <head>
        <meta property="og:site_name" content="Example AI" />
      </head>
      <body>
        <h1>AI Engineer</h1>
        <p>Location: Bengaluru</p>
        <p>Experience: 0-2 years. Bachelor's degree in Computer Science.</p>
        <p>Required skills: Python, FastAPI, SQL, Machine Learning, Deep Learning, Docker.</p>
        <form>
          <label>Why do you want to join our company?</label>
        </form>
      </body>
    </html>
    """
    result = extract_from_html(html, "https://example.com/careers/ai-engineer")
    assert result.job_title == "AI Engineer"
    assert result.company == "Example AI"
    assert result.experience == "0-2 years"
    assert result.education == "Bachelor's degree"
    assert "Python" in result.required_skills
    assert "FastAPI" in result.required_skills
    assert "SQL" in result.required_skills
    assert "Machine Learning" in result.required_skills
    assert "Why do you want to join our company?" in result.application_questions


def test_ssrf_local_urls_blocked():
    client = TestClient(app)
    _register(client, "ssrf@example.com")

    for bad_url in [
        "http://127.0.0.1:8000/health",
        "http://localhost:5432/",
        "http://169.254.169.254/latest/meta-data/",
        "file:///etc/passwd",
    ]:
        res = client.post("/api/jobs/analyze", json={"job_url": bad_url})
        assert res.status_code == 400


def test_analyze_save_and_cross_user_isolation():
    client_a = TestClient(app)
    client_b = TestClient(app)
    _register(client_a, "job_a@example.com")
    _register(client_b, "job_b@example.com")

    analyze_res = client_a.post(
        "/api/jobs/analyze",
        json={
            "job_url": "https://careers.example.com/ai-engineer",
            "raw_text": (
                "AI Engineer\nLocation: Remote\n0-2 years experience.\n"
                "Skills: Python, FastAPI, PostgreSQL, React, TypeScript.\n"
                "Why should we hire you?"
            ),
        },
    )
    assert analyze_res.status_code == 200
    analyzed = analyze_res.json()
    assert "Python" in analyzed["required_skills"]
    assert analyzed["location"] == "Remote"

    save_res = client_a.post("/api/jobs", json=analyzed)
    assert save_res.status_code == 201
    job_id = save_res.json()["id"]

    assert len(client_a.get("/api/jobs").json()) == 1
    assert client_b.get(f"/api/jobs/{job_id}").status_code == 404
    assert client_b.delete(f"/api/jobs/{job_id}").status_code == 404
