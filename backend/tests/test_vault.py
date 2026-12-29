import base64
import os
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.database import Base, get_db
from app.main import app
from app.models.vault import EncryptedProfile, EncryptedResume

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


def _b64(n: int) -> str:
    return base64.b64encode(os.urandom(n)).decode("ascii")


def _register_and_init_vault(client: TestClient, email: str) -> None:
    res = client.post(
        "/api/auth/register",
        json={"email": email, "password": "StrongPassword!123"},
    )
    assert res.status_code == 201
    init_res = client.post(
        "/api/vault/initialize",
        json={
            "encrypted_dek": _b64(48),
            "salt": _b64(16),
            "kdf_params": {
                "algorithm": "argon2id",
                "time_cost": 3,
                "memory_cost": 65536,
                "parallelism": 1,
                "hash_len": 32,
            },
            "nonce": _b64(12),
            "crypto_version": 1,
        },
    )
    assert init_res.status_code == 201


def test_vault_requires_authentication():
    client = TestClient(app)
    assert client.get("/api/vault/metadata").status_code == 401
    assert client.get("/api/vault/profile").status_code == 401
    assert client.get("/api/vault/resumes").status_code == 401


def test_vault_initialize_and_profile_ciphertext_only():
    client = TestClient(app)
    _register_and_init_vault(client, "vaultuser@example.com")

    # Duplicate initialization rejected
    dup = client.post(
        "/api/vault/initialize",
        json={
            "encrypted_dek": _b64(48),
            "salt": _b64(16),
            "kdf_params": {
                "algorithm": "argon2id",
                "time_cost": 3,
                "memory_cost": 65536,
                "parallelism": 1,
                "hash_len": 32,
            },
            "nonce": _b64(12),
        },
    )
    assert dup.status_code == 409

    fake_ciphertext = _b64(128)
    fake_nonce = _b64(12)
    put_res = client.put(
        "/api/vault/profile",
        json={"ciphertext": fake_ciphertext, "nonce": fake_nonce, "crypto_version": 1},
    )
    assert put_res.status_code == 200

    get_res = client.get("/api/vault/profile")
    assert get_res.status_code == 200
    assert get_res.json()["ciphertext"] == fake_ciphertext
    assert get_res.json()["nonce"] == fake_nonce

    db = TestingSessionLocal()
    row = db.query(EncryptedProfile).first()
    assert row is not None
    assert row.ciphertext == base64.b64decode(fake_ciphertext)
    db.close()


def test_invalid_nonce_length_rejected():
    client = TestClient(app)
    _register_and_init_vault(client, "nonce@example.com")
    res = client.put(
        "/api/vault/profile",
        json={"ciphertext": _b64(64), "nonce": _b64(8), "crypto_version": 1},
    )
    assert res.status_code == 422


def test_resume_upload_and_cross_user_isolation():
    client_a = TestClient(app)
    client_b = TestClient(app)
    _register_and_init_vault(client_a, "alice_v@example.com")
    _register_and_init_vault(client_b, "bob_v@example.com")

    upload_res = client_a.post(
        "/api/vault/resume",
        json={
            "ciphertext": _b64(256),
            "nonce": _b64(12),
            "file_metadata": {"mime_type": "application/pdf", "crypto_version": 1},
        },
    )
    assert upload_res.status_code == 201
    resume_id = upload_res.json()["id"]

    # User A can fetch their resume
    assert client_a.get(f"/api/vault/resume/{resume_id}").status_code == 200

    # User B cannot read or delete User A's resume
    assert client_b.get(f"/api/vault/resume/{resume_id}").status_code == 404
    assert client_b.delete(f"/api/vault/resume/{resume_id}").status_code == 404

    # Verify DB only stores binary ciphertext
    db = TestingSessionLocal()
    row = db.query(EncryptedResume).first()
    assert row is not None
    assert isinstance(row.ciphertext, bytes)
    db.close()
