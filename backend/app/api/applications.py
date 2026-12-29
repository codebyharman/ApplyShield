import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.permissions import get_current_user, record_audit_event
from app.db.database import get_db
from app.models.application import Application, ApplicationEvent
from app.models.job import Job
from app.models.user import User
from app.schemas.application import (
    ApplicationAnalyticsResponse,
    ApplicationCreateRequest,
    ApplicationResponse,
    ApplicationUpdateRequest,
)

router = APIRouter(prefix="/api/applications", tags=["Application Tracker"])


def _to_response(app_row: Application, job: Job | None) -> ApplicationResponse:
    return ApplicationResponse(
        id=app_row.id,
        user_id=app_row.user_id,
        job_id=app_row.job_id,
        job_title=job.job_title if job else None,
        company=job.company if job else None,
        job_url=job.job_url if job else None,
        status=app_row.status,
        confirmation_ref=app_row.confirmation_ref,
        submitted_at=app_row.submitted_at,
        created_at=app_row.created_at,
        updated_at=app_row.updated_at,
    )


@router.get("/analytics", response_model=ApplicationAnalyticsResponse)
def get_application_analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.query(Application).filter(Application.user_id == current_user.id).all()
    today = datetime.now(timezone.utc).date()

    counts = {"Draft": 0, "Applied": 0, "Interview": 0, "Offer": 0, "Rejected": 0}
    applied_today = 0

    for row in rows:
        if row.status in counts:
            counts[row.status] += 1
        if row.submitted_at is not None:
            sub_dt = row.submitted_at
            if sub_dt.tzinfo is None:
                sub_dt = sub_dt.replace(tzinfo=timezone.utc)
            if sub_dt.date() == today:
                applied_today += 1

    return ApplicationAnalyticsResponse(
        total=len(rows),
        draft=counts["Draft"],
        applied=counts["Applied"],
        interview=counts["Interview"],
        offer=counts["Offer"],
        rejected=counts["Rejected"],
        applied_today=applied_today,
    )


@router.post("", response_model=ApplicationResponse, status_code=status.HTTP_201_CREATED)
def create_application(
    payload: ApplicationCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = db.query(Job).filter(Job.id == payload.job_id, Job.user_id == current_user.id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    existing = (
        db.query(Application)
        .filter(Application.user_id == current_user.id, Application.job_id == payload.job_id)
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Duplicate application detected for this job",
        )

    submitted_at = datetime.now(timezone.utc) if payload.status == "Applied" else None
    app_row = Application(
        user_id=current_user.id,
        job_id=payload.job_id,
        status=payload.status,
        confirmation_ref=payload.confirmation_ref,
        submitted_at=submitted_at,
    )
    db.add(app_row)
    db.flush()

    db.add(
        ApplicationEvent(
            application_id=app_row.id,
            status=payload.status,
            note=payload.note,
        )
    )
    db.commit()
    db.refresh(app_row)

    record_audit_event(
        db,
        "APPLICATION_CREATED",
        user_id=current_user.id,
        metadata={"status": app_row.status},
    )
    return _to_response(app_row, job)


@router.get("", response_model=list[ApplicationResponse])
def list_applications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Application)
        .filter(Application.user_id == current_user.id)
        .order_by(Application.updated_at.desc())
        .all()
    )
    return [_to_response(row, row.job) for row in rows]


@router.patch("/{application_id}", response_model=ApplicationResponse)
def update_application_status(
    application_id: uuid.UUID,
    payload: ApplicationUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    app_row = (
        db.query(Application)
        .filter(Application.id == application_id, Application.user_id == current_user.id)
        .first()
    )
    if not app_row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

    app_row.status = payload.status
    if payload.confirmation_ref is not None:
        app_row.confirmation_ref = payload.confirmation_ref
    if payload.status == "Applied" and app_row.submitted_at is None:
        app_row.submitted_at = datetime.now(timezone.utc)

    db.add(
        ApplicationEvent(
            application_id=app_row.id,
            status=payload.status,
            note=payload.note,
        )
    )
    db.commit()
    db.refresh(app_row)

    record_audit_event(
        db,
        "APPLICATION_STATUS_UPDATED",
        user_id=current_user.id,
        metadata={"status": app_row.status},
    )
    return _to_response(app_row, app_row.job)


@router.delete("/{application_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_application(
    application_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    app_row = (
        db.query(Application)
        .filter(Application.id == application_id, Application.user_id == current_user.id)
        .first()
    )
    if not app_row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    db.delete(app_row)
    db.commit()
