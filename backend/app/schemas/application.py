import uuid
from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field

ApplicationStatus = Literal["Draft", "Applied", "Interview", "Offer", "Rejected"]


class ApplicationCreateRequest(BaseModel):
    job_id: uuid.UUID
    status: ApplicationStatus = "Draft"
    confirmation_ref: str | None = Field(default=None, max_length=255)
    note: str | None = Field(default=None, max_length=500)


class ApplicationUpdateRequest(BaseModel):
    status: ApplicationStatus
    confirmation_ref: str | None = Field(default=None, max_length=255)
    note: str | None = Field(default=None, max_length=500)


class ApplicationResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    job_id: uuid.UUID
    job_title: str | None = None
    company: str | None = None
    job_url: str | None = None
    status: str
    confirmation_ref: str | None = None
    submitted_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class ApplicationAnalyticsResponse(BaseModel):
    total: int
    draft: int
    applied: int
    interview: int
    offer: int
    rejected: int
    applied_today: int
