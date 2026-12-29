import base64
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session
from app.core.permissions import get_current_user
from app.core.security import SESSION_COOKIE_NAME
from app.db.database import get_db
from app.models.application import Application
from app.models.job import Job
from app.models.user import User
from app.models.vault import EncryptedProfile, EncryptedResume, EncryptedVault

router = APIRouter(prefix="/api/account", tags=["Account"])


def _b64(raw: bytes) -> str:
    return base64.b64encode(raw).decode("ascii")


@router.get("/export")
def export_account_data(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Export account metadata, encrypted vault blobs, saved jobs, and applications."""
    vault = db.query(EncryptedVault).filter(EncryptedVault.user_id == current_user.id).first()
    vault_data = None
    if vault:
        profile = db.query(EncryptedProfile).filter(EncryptedProfile.vault_id == vault.id).first()
        resumes = db.query(EncryptedResume).filter(EncryptedResume.vault_id == vault.id).all()
        vault_data = {
            "id": str(vault.id),
            "encrypted_dek": _b64(vault.encrypted_dek),
            "salt": _b64(vault.salt),
            "kdf_params": vault.kdf_params,
            "nonce": _b64(vault.nonce),
            "crypto_version": vault.crypto_version,
            "encrypted_profile": (
                {
                    "ciphertext": _b64(profile.ciphertext),
                    "nonce": _b64(profile.nonce),
                    "crypto_version": profile.crypto_version,
                }
                if profile
                else None
            ),
            "encrypted_resumes": [
                {
                    "id": str(r.id),
                    "ciphertext": _b64(r.ciphertext),
                    "nonce": _b64(r.nonce),
                    "file_metadata": r.file_metadata,
                }
                for r in resumes
            ],
        }

    jobs = db.query(Job).filter(Job.user_id == current_user.id).all()
    apps = db.query(Application).filter(Application.user_id == current_user.id).all()

    return {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "user": {"id": str(current_user.id), "email": current_user.email},
        "vault": vault_data,
        "jobs": [
            {
                "id": str(j.id),
                "job_url": j.job_url,
                "company": j.company,
                "job_title": j.job_title,
                "required_skills": j.required_skills,
            }
            for j in jobs
        ],
        "applications": [
            {
                "id": str(a.id),
                "job_id": str(a.job_id),
                "status": a.status,
                "confirmation_ref": a.confirmation_ref,
                "submitted_at": a.submitted_at.isoformat() if a.submitted_at else None,
            }
            for a in apps
        ],
    }


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def delete_account(
    response: Response,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Permanently delete the authenticated user and all cascaded data."""
    db.delete(current_user)
    db.commit()
    response.delete_cookie(key=SESSION_COOKIE_NAME, path="/")
