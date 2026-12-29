import base64
import binascii
import uuid
from datetime import datetime
from pydantic import BaseModel, Field, field_validator


def _decode_b64(value: str, expected_len: int | None = None) -> bytes:
    try:
        raw = base64.b64decode(value, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ValueError("Invalid base64 encoding") from exc
    if not raw:
        raise ValueError("Binary payload cannot be empty")
    if expected_len is not None and len(raw) != expected_len:
        raise ValueError(f"Expected {expected_len} bytes, got {len(raw)}")
    return raw


class KdfParams(BaseModel):
    algorithm: str = Field("argon2id", pattern="^argon2id$")
    time_cost: int = Field(3, ge=1, le=20)
    memory_cost: int = Field(65536, ge=8192, le=1048576)
    parallelism: int = Field(1, ge=1, le=16)
    hash_len: int = Field(32, ge=32, le=64)


class VaultInitializeRequest(BaseModel):
    encrypted_dek: str
    salt: str
    kdf_params: KdfParams
    nonce: str
    crypto_version: int = Field(1, ge=1, le=10)

    @field_validator("encrypted_dek")
    @classmethod
    def validate_encrypted_dek(cls, v: str) -> str:
        _decode_b64(v)
        return v

    @field_validator("salt")
    @classmethod
    def validate_salt(cls, v: str) -> str:
        _decode_b64(v, expected_len=16)
        return v

    @field_validator("nonce")
    @classmethod
    def validate_nonce(cls, v: str) -> str:
        _decode_b64(v, expected_len=12)
        return v


class VaultMetadataResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    encrypted_dek: str
    salt: str
    kdf_params: dict
    nonce: str
    crypto_version: int
    created_at: datetime


class EncryptedProfilePutRequest(BaseModel):
    ciphertext: str
    nonce: str
    crypto_version: int = Field(1, ge=1, le=10)

    @field_validator("ciphertext")
    @classmethod
    def validate_ciphertext(cls, v: str) -> str:
        _decode_b64(v)
        return v

    @field_validator("nonce")
    @classmethod
    def validate_nonce(cls, v: str) -> str:
        _decode_b64(v, expected_len=12)
        return v


class EncryptedProfileResponse(BaseModel):
    id: uuid.UUID
    vault_id: uuid.UUID
    ciphertext: str
    nonce: str
    crypto_version: int
    updated_at: datetime


class EncryptedResumeUploadRequest(BaseModel):
    ciphertext: str
    nonce: str
    file_metadata: dict = Field(default_factory=dict)

    @field_validator("ciphertext")
    @classmethod
    def validate_ciphertext(cls, v: str) -> str:
        _decode_b64(v)
        return v

    @field_validator("nonce")
    @classmethod
    def validate_nonce(cls, v: str) -> str:
        _decode_b64(v, expected_len=12)
        return v


class EncryptedResumeSummaryResponse(BaseModel):
    id: uuid.UUID
    vault_id: uuid.UUID
    file_metadata: dict
    created_at: datetime


class EncryptedResumeDetailResponse(EncryptedResumeSummaryResponse):
    ciphertext: str
    nonce: str
