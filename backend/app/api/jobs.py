import uuid
import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.permissions import get_current_user, record_audit_event
from app.db.database import get_db
from app.models.job import Job
from app.models.user import User
from app.schemas.job import (
    AnswerGenerateRequest,
    AnswerGenerateResponse,
    JobAnalysisResult,
    JobAnalyzeRequest,
    JobCreateRequest,
    JobMatchRequest,
    JobMatchResponse,
    JobResponse,
)
from app.services.answer_generator import generate_grounded_answer
from app.services.job_extractor import analyze_job
from app.services.resume_matcher import match_resume_to_job

router = APIRouter(prefix="/api/jobs", tags=["Job Analyzer"])


@router.post("/analyze", response_model=JobAnalysisResult)
def analyze_job_endpoint(
    payload: JobAnalyzeRequest,
    current_user: User = Depends(get_current_user),
):
    """Analyze a job URL (or pasted description) into structured requirements."""
    try:
        return analyze_job(payload.job_url, payload.raw_text)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to fetch job page automatically. Try pasting the job description text.",
        ) from exc


@router.post("/match", response_model=JobMatchResponse)
def match_resume_endpoint(
    payload: JobMatchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Compare client-extracted (redacted) resume text against a saved or provided job."""
    job_description = payload.job_description
    required_skills = list(payload.required_skills)

    if payload.job_id is not None:
        job = db.query(Job).filter(Job.id == payload.job_id, Job.user_id == current_user.id).first()
        if not job:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
        job_description = job.job_description
        if not required_skills:
            required_skills = list(job.required_skills)

    if not job_description or not job_description.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide either a valid job_id or job_description",
        )

    result = match_resume_to_job(
        resume_text=payload.resume_text,
        job_description=job_description,
        required_skills=required_skills,
    )
    record_audit_event(
        db,
        "RESUME_MATCHED",
        user_id=current_user.id,
        metadata={"overall_score": result.overall_score},
    )
    return result


@router.post("/generate-answer", response_model=AnswerGenerateResponse)
def generate_answer_endpoint(
    payload: AnswerGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate a profile-grounded draft answer (never fabricates restricted fields)."""
    result = generate_grounded_answer(payload)
    record_audit_event(
        db,
        "ANSWER_GENERATED",
        user_id=current_user.id,
        metadata={"category": result.category, "manual": result.requires_manual_input},
    )
    return result


@router.post("", response_model=JobResponse, status_code=status.HTTP_201_CREATED)
def save_job(
    payload: JobCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = Job(
        user_id=current_user.id,
        job_url=payload.job_url,
        company=payload.company,
        job_title=payload.job_title,
        location=payload.location,
        experience=payload.experience,
        education=payload.education,
        job_description=payload.job_description,
        required_skills=payload.required_skills,
        application_questions=payload.application_questions,
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    record_audit_event(db, "JOB_SAVED", user_id=current_user.id, metadata={"job_id": str(job.id)})
    return JobResponse.model_validate(job)


@router.get("", response_model=list[JobResponse])
def list_jobs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    jobs = (
        db.query(Job)
        .filter(Job.user_id == current_user.id)
        .order_by(Job.created_at.desc())
        .all()
    )
    return [JobResponse.model_validate(j) for j in jobs]


@router.get("/{job_id}", response_model=JobResponse)
def get_job(
    job_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = db.query(Job).filter(Job.id == job_id, Job.user_id == current_user.id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    return JobResponse.model_validate(job)


@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_job(
    job_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = db.query(Job).filter(Job.id == job_id, Job.user_id == current_user.id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    db.delete(job)
    db.commit()
