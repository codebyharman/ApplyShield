from datetime import datetime, timedelta, timezone
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import SESSION_COOKIE_NAME, hash_session_token
from app.db.database import Base, get_db
from app.main import app
from app.models.user import User, UserSession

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


def test_register_hashes_password_with_argon2id():
    client = TestClient(app)
    res = client.post(
        "/api/auth/register",
        json={"email": "alice@example.com", "password": "StrongPassword!123"},
    )
    assert res.status_code == 201
    data = res.json()
    assert data["user"]["email"] == "alice@example.com"
    assert SESSION_COOKIE_NAME in res.cookies

    db = TestingSessionLocal()
    user = db.query(User).filter(User.email == "alice@example.com").first()
    assert user is not None
    assert user.password_hash.startswith("$argon2id$")
    assert "StrongPassword!123" not in user.password_hash
    db.close()


def test_duplicate_registration_rejected():
    client = TestClient(app)
    payload = {"email": "bob@example.com", "password": "StrongPassword!123"}
    assert client.post("/api/auth/register", json=payload).status_code == 201
    res = client.post("/api/auth/register", json=payload)
    assert res.status_code == 409


def test_invalid_login_denied():
    client = TestClient(app)
    client.post(
        "/api/auth/register",
        json={"email": "carol@example.com", "password": "StrongPassword!123"},
    )
    client.cookies.clear()
    res = client.post(
        "/api/auth/login",
        json={"email": "carol@example.com", "password": "WrongPassword!"},
    )
    assert res.status_code == 401


def test_unauthenticated_access_denied():
    client = TestClient(app)
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/security/events").status_code == 401


def test_login_logout_revokes_session():
    client = TestClient(app)
    client.post(
        "/api/auth/register",
        json={"email": "dave@example.com", "password": "StrongPassword!123"},
    )
    assert client.get("/api/auth/me").status_code == 200

    saved_token = client.cookies.get(SESSION_COOKIE_NAME)
    assert saved_token is not None

    logout_res = client.post("/api/auth/logout")
    assert logout_res.status_code == 200

    # Replaying old session cookie must fail because session is revoked server-side
    client.cookies.set(SESSION_COOKIE_NAME, saved_token)
    assert client.get("/api/auth/me").status_code == 401


def test_expired_session_rejected():
    client = TestClient(app)
    client.post(
        "/api/auth/register",
        json={"email": "eve@example.com", "password": "StrongPassword!123"},
    )
    token = client.cookies.get(SESSION_COOKIE_NAME)
    assert token is not None

    db = TestingSessionLocal()
    session_row = (
        db.query(UserSession)
        .filter(UserSession.token_hash == hash_session_token(token))
        .first()
    )
    session_row.expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
    db.commit()
    db.close()

    assert client.get("/api/auth/me").status_code == 401


def test_security_events_isolated_per_user():
    client_a = TestClient(app)
    client_b = TestClient(app)

    res_a = client_a.post(
        "/api/auth/register",
        json={"email": "usera@example.com", "password": "StrongPassword!123"},
    )
    res_b = client_b.post(
        "/api/auth/register",
        json={"email": "userb@example.com", "password": "StrongPassword!123"},
    )
    assert res_a.status_code == 201
    assert res_b.status_code == 201

    client_b.post("/api/auth/logout")

    events_a = client_a.get("/api/security/events")
    assert events_a.status_code == 200
    event_types_a = [e["event_type"] for e in events_a.json()]
    assert "USER_REGISTERED" in event_types_a
    assert "LOGOUT" not in event_types_a
