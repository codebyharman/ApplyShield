import base64
import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.permissions import get_current_user, record_audit_event
from app.db.database import get_db
from app.models.user import User
from app.models.vault import EncryptedProfile, EncryptedResume, EncryptedVault
from app.schemas.vault import (
    EncryptedProfilePutRequest,
    EncryptedProfileResponse,
    EncryptedResumeDetailResponse,
    EncryptedResumeSummaryResponse,
    EncryptedResumeUploadRequest,
    VaultInitializeRequest,
    VaultMetadataResponse,
)

router = APIRouter(prefix="/api/vault", tags=["Encrypted Vault"])


def _b64_encode(raw: bytes) -> str:
    return base64.b64encode(raw).decode("ascii")


def _b64_decode(value: str) -> bytes:
    return base64.b64decode(value, validate=True)


def _get_user_vault_or_404(db: Session, user_id: uuid.UUID) -> EncryptedVault:
    vault = db.query(EncryptedVault).filter(EncryptedVault.user_id == user_id).first()
    if not vault:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Encrypted vault not initialized",
        )
    return vault


@router.get("/metadata", response_model=VaultMetadataResponse)
def get_vault_metadata(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    vault = _get_user_vault_or_404(db, current_user.id)
    return VaultMetadataResponse(
        id=vault.id,
        user_id=vault.user_id,
        encrypted_dek=_b64_encode(vault.encrypted_dek),
        salt=_b64_encode(vault.salt),
        kdf_params=vault.kdf_params,
        nonce=_b64_encode(vault.nonce),
        crypto_version=vault.crypto_version,
        created_at=vault.created_at,
    )


@router.post("/initialize", response_model=VaultMetadataResponse, status_code=status.HTTP_201_CREATED)
def initialize_vault(
    payload: VaultInitializeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    existing = db.query(EncryptedVault).filter(EncryptedVault.user_id == current_user.id).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Encrypted vault already initialized",
        )

    vault = EncryptedVault(
        user_id=current_user.id,
        encrypted_dek=_b64_decode(payload.encrypted_dek),
        salt=_b64_decode(payload.salt),
        kdf_params=payload.kdf_params.model_dump(),
        nonce=_b64_decode(payload.nonce),
        crypto_version=payload.crypto_version,
    )
    db.add(vault)
    db.commit()
    db.refresh(vault)

    record_audit_event(
        db,
        "VAULT_INITIALIZED",
        user_id=current_user.id,
        metadata={"crypto_version": vault.crypto_version},
    )

    return VaultMetadataResponse(
        id=vault.id,
        user_id=vault.user_id,
        encrypted_dek=_b64_encode(vault.encrypted_dek),
        salt=_b64_encode(vault.salt),
        kdf_params=vault.kdf_params,
        nonce=_b64_encode(vault.nonce),
        crypto_version=vault.crypto_version,
        created_at=vault.created_at,
    )


@router.post("/rotate-key", response_model=VaultMetadataResponse)
def rotate_vault_key(
    payload: VaultInitializeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update wrapped DEK, salt, nonce, and KDF params after client-side key rotation."""
    vault = _get_user_vault_or_404(db, current_user.id)
    vault.encrypted_dek = _b64_decode(payload.encrypted_dek)
    vault.salt = _b64_decode(payload.salt)
    vault.kdf_params = payload.kdf_params.model_dump()
    vault.nonce = _b64_decode(payload.nonce)
    vault.crypto_version = payload.crypto_version
    db.commit()
    db.refresh(vault)

    record_audit_event(
        db,
        "VAULT_KEY_ROTATED",
        user_id=current_user.id,
        metadata={"crypto_version": vault.crypto_version},
    )

    return VaultMetadataResponse(
        id=vault.id,
        user_id=vault.user_id,
        encrypted_dek=_b64_encode(vault.encrypted_dek),
        salt=_b64_encode(vault.salt),
        kdf_params=vault.kdf_params,
        nonce=_b64_encode(vault.nonce),
        crypto_version=vault.crypto_version,
        created_at=vault.created_at,
    )


@router.put("/profile", response_model=EncryptedProfileResponse)
def save_encrypted_profile(
    payload: EncryptedProfilePutRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    vault = _get_user_vault_or_404(db, current_user.id)
    profile = db.query(EncryptedProfile).filter(EncryptedProfile.vault_id == vault.id).first()

    if profile:
        profile.ciphertext = _b64_decode(payload.ciphertext)
        profile.nonce = _b64_decode(payload.nonce)
        profile.crypto_version = payload.crypto_version
    else:
        profile = EncryptedProfile(
            vault_id=vault.id,
            ciphertext=_b64_decode(payload.ciphertext),
            nonce=_b64_decode(payload.nonce),
            crypto_version=payload.crypto_version,
        )
        db.add(profile)

    db.commit()
    db.refresh(profile)

    record_audit_event(db, "PROFILE_UPDATED", user_id=current_user.id)

    return EncryptedProfileResponse(
        id=profile.id,
        vault_id=profile.vault_id,
        ciphertext=_b64_encode(profile.ciphertext),
        nonce=_b64_encode(profile.nonce),
        crypto_version=profile.crypto_version,
        updated_at=profile.updated_at,
    )


@router.get("/profile", response_model=EncryptedProfileResponse)
def get_encrypted_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    vault = _get_user_vault_or_404(db, current_user.id)
    profile = db.query(EncryptedProfile).filter(EncryptedProfile.vault_id == vault.id).first()
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Encrypted profile not found",
        )

    return EncryptedProfileResponse(
        id=profile.id,
        vault_id=profile.vault_id,
        ciphertext=_b64_encode(profile.ciphertext),
        nonce=_b64_encode(profile.nonce),
        crypto_version=profile.crypto_version,
        updated_at=profile.updated_at,
    )


@router.post("/resume", response_model=EncryptedResumeSummaryResponse, status_code=status.HTTP_201_CREATED)
def upload_encrypted_resume(
    payload: EncryptedResumeUploadRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    vault = _get_user_vault_or_404(db, current_user.id)
    safe_metadata = {
        "mime_type": str(payload.file_metadata.get("mime_type", "application/pdf"))[:64],
        "crypto_version": int(payload.file_metadata.get("crypto_version", 1)),
    }

    resume = EncryptedResume(
        vault_id=vault.id,
        ciphertext=_b64_decode(payload.ciphertext),
        nonce=_b64_decode(payload.nonce),
        file_metadata=safe_metadata,
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)

    record_audit_event(db, "RESUME_UPLOADED", user_id=current_user.id)

    return EncryptedResumeSummaryResponse(
        id=resume.id,
        vault_id=resume.vault_id,
        file_metadata=resume.file_metadata,
        created_at=resume.created_at,
    )


@router.get("/resumes", response_model=list[EncryptedResumeSummaryResponse])
def list_encrypted_resumes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    vault = _get_user_vault_or_404(db, current_user.id)
    resumes = (
        db.query(EncryptedResume)
        .filter(EncryptedResume.vault_id == vault.id)
        .order_by(EncryptedResume.created_at.desc())
        .all()
    )
    return [
        EncryptedResumeSummaryResponse(
            id=r.id,
            vault_id=r.vault_id,
            file_metadata=r.file_metadata,
            created_at=r.created_at,
        )
        for r in resumes
    ]


@router.get("/resume/{resume_id}", response_model=EncryptedResumeDetailResponse)
def get_encrypted_resume(
    resume_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    vault = _get_user_vault_or_404(db, current_user.id)
    resume = (
        db.query(EncryptedResume)
        .filter(EncryptedResume.id == resume_id, EncryptedResume.vault_id == vault.id)
        .first()
    )
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Encrypted resume not found",
        )

    return EncryptedResumeDetailResponse(
        id=resume.id,
        vault_id=resume.vault_id,
        file_metadata=resume.file_metadata,
        ciphertext=_b64_encode(resume.ciphertext),
        nonce=_b64_encode(resume.nonce),
        created_at=resume.created_at,
    )


@router.delete("/resume/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_encrypted_resume(
    resume_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    vault = _get_user_vault_or_404(db, current_user.id)
    resume = (
        db.query(EncryptedResume)
        .filter(EncryptedResume.id == resume_id, EncryptedResume.vault_id == vault.id)
        .first()
    )
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Encrypted resume not found",
        )

    db.delete(resume)
    db.commit()
    record_audit_event(db, "RESUME_DELETED", user_id=current_user.id)
