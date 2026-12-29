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


def _register_and_save_job(client: TestClient, email: str) -> str:
    reg = client.post(
        "/api/auth/register",
        json={"email": email, "password": "StrongPassword!123"},
    )
    assert reg.status_code == 201
    job_res = client.post(
        "/api/jobs",
        json={
            "job_url": "https://careers.example.com/ai-engineer",
            "company": "Example AI",
            "job_title": "AI Engineer",
            "job_description": "Python and FastAPI backend.",
            "required_skills": ["Python", "FastAPI"],
            "application_questions": [],
        },
    )
    assert job_res.status_code == 201
    return job_res.json()["id"]


def test_create_update_analytics_and_duplicate_detection():
    client = TestClient(app)
    job_id = _register_and_save_job(client, "tracker@example.com")

    create_res = client.post(
        "/api/applications",
        json={"job_id": job_id, "status": "Draft"},
    )
    assert create_res.status_code == 201
    app_data = create_res.json()
    app_id = app_data["id"]
    assert app_data["submitted_at"] is None

    # Duplicate application for the same job must return 409
    dup_res = client.post(
        "/api/applications",
        json={"job_id": job_id, "status": "Applied"},
    )
    assert dup_res.status_code == 409

    # Transition Draft -> Applied sets submitted_at
    patch_res = client.patch(
        f"/api/applications/{app_id}",
        json={"status": "Applied", "confirmation_ref": "CONF-12345"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "Applied"
    assert patch_res.json()["submitted_at"] is not None
    assert patch_res.json()["confirmation_ref"] == "CONF-12345"

    analytics = client.get("/api/applications/analytics")
    assert analytics.status_code == 200
    assert analytics.json()["total"] == 1
    assert analytics.json()["applied"] == 1
    assert analytics.json()["applied_today"] == 1


def test_applications_isolated_per_user():
    client_a = TestClient(app)
    client_b = TestClient(app)
    job_id_a = _register_and_save_job(client_a, "app_a@example.com")
    _register_and_save_job(client_b, "app_b@example.com")

    # User B cannot create an application for User A's job
    assert client_b.post("/api/applications", json={"job_id": job_id_a, "status": "Draft"}).status_code == 404

    app_a = client_a.post("/api/applications", json={"job_id": job_id_a, "status": "Applied"}).json()
    app_id_a = app_a["id"]

    # User B cannot update or delete User A's application
    assert client_b.patch(f"/api/applications/{app_id_a}", json={"status": "Rejected"}).status_code == 404
    assert client_b.delete(f"/api/applications/{app_id_a}").status_code == 404
