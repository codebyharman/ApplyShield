import base64
import json
import os
import pytest
from argon2.low_level import Type, hash_secret_raw
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.database import Base, get_db
from app.main import app
from app.models.audit_log import AuditLog
from app.models.vault import EncryptedProfile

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


def test_security_headers_and_no_store_on_sensitive_routes():
    client = TestClient(app)
    res_health = client.get("/health")
    assert res_health.headers["X-Content-Type-Options"] == "nosniff"
    assert res_health.headers["X-Frame-Options"] == "DENY"
    assert res_health.headers["Referrer-Policy"] == "no-referrer"

    res_vault = client.get("/api/vault/metadata")
    assert res_vault.status_code == 401
    assert res_vault.headers["Cache-Control"] == "no-store"


def test_all_private_endpoints_require_authentication():
    client = TestClient(app)
    private_calls = [
        ("GET", "/api/auth/me"),
        ("GET", "/api/security/status"),
        ("GET", "/api/security/events"),
        ("GET", "/api/vault/metadata"),
        ("GET", "/api/vault/profile"),
        ("GET", "/api/vault/resumes"),
        ("GET", "/api/jobs"),
        ("GET", "/api/applications"),
        ("GET", "/api/applications/analytics"),
    ]
    for method, path in private_calls:
        res = client.request(method, path)
        assert res.status_code == 401, f"Expected 401 for {method} {path}, got {res.status_code}"


def test_argon2id_kdf_determinism_and_wrong_password_divergence():
    salt = os.urandom(16)
    kek_good = hash_secret_raw(
        secret=b"MyVaultSecret!2026",
        salt=salt,
        time_cost=3,
        memory_cost=65536,
        parallelism=1,
        hash_len=32,
        type=Type.ID,
    )
    kek_same = hash_secret_raw(
        secret=b"MyVaultSecret!2026",
        salt=salt,
        time_cost=3,
        memory_cost=65536,
        parallelism=1,
        hash_len=32,
        type=Type.ID,
    )
    kek_wrong = hash_secret_raw(
        secret=b"WrongVaultSecret!",
        salt=salt,
        time_cost=3,
        memory_cost=65536,
        parallelism=1,
        hash_len=32,
        type=Type.ID,
    )
    assert kek_good == kek_same
    assert kek_good != kek_wrong


def test_audit_logs_and_db_never_expose_sensitive_data():
    client = TestClient(app)
    account_pw = "SuperSecretAccountPW!99"
    res = client.post(
        "/api/auth/register",
        json={"email": "auditcheck@example.com", "password": account_pw},
    )
    assert res.status_code == 201

    client.post(
        "/api/vault/initialize",
        json={
            "encrypted_dek": base64.b64encode(os.urandom(48)).decode("ascii"),
            "salt": base64.b64encode(os.urandom(16)).decode("ascii"),
            "kdf_params": {
                "algorithm": "argon2id",
                "time_cost": 3,
                "memory_cost": 65536,
                "parallelism": 1,
                "hash_len": 32,
            },
            "nonce": base64.b64encode(os.urandom(12)).decode("ascii"),
        },
    )
    opaque_cipher = base64.b64encode(os.urandom(96)).decode("ascii")
    client.put(
        "/api/vault/profile",
        json={
            "ciphertext": opaque_cipher,
            "nonce": base64.b64encode(os.urandom(12)).decode("ascii"),
        },
    )

    status_res = client.get("/api/security/status")
    assert status_res.status_code == 200
    assert status_res.json()["data_encryption"] == "Client-side AES-256-GCM"
    assert status_res.json()["sensitive_data_logging"] == "Disabled"

    db = TestingSessionLocal()
    logs = db.query(AuditLog).all()
    assert len(logs) >= 3
    for log in logs:
        serialized = json.dumps(log.event_metadata)
        assert account_pw not in serialized
        assert opaque_cipher not in serialized
        assert "auditcheck@example.com" not in serialized

    profile = db.query(EncryptedProfile).first()
    assert profile is not None
    assert profile.ciphertext == base64.b64decode(opaque_cipher)
    db.close()
