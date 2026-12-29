import uuid
from datetime import datetime
from pydantic import BaseModel, Field


class JobAnalyzeRequest(BaseModel):
    job_url: str = Field(..., min_length=8, max_length=2048)
    raw_text: str | None = Field(default=None, max_length=50000)


class JobAnalysisResult(BaseModel):
    job_url: str
    company: str | None = None
    job_title: str | None = None
    location: str | None = None
    experience: str | None = None
    education: str | None = None
    job_description: str
    required_skills: list[str] = Field(default_factory=list)
    application_questions: list[str] = Field(default_factory=list)


class JobCreateRequest(JobAnalysisResult):
    pass


class JobResponse(JobAnalysisResult):
    id: uuid.UUID
    user_id: uuid.UUID
    created_at: datetime

    model_config = {"from_attributes": True}


class JobMatchRequest(BaseModel):
    job_id: uuid.UUID | None = None
    job_description: str | None = Field(default=None, max_length=50000)
    required_skills: list[str] = Field(default_factory=list)
    resume_text: str = Field(..., min_length=20, max_length=60000)


class SkillMatchDetail(BaseModel):
    skill: str
    score: float
    matched: bool
    evidence: str | None = None


class JobMatchResponse(BaseModel):
    overall_score: float
    semantic_similarity: float
    skill_coverage: float
    matched_skills: list[SkillMatchDetail]
    missing_skills: list[str]
    recommendations: list[str]
    engine: str


class AnswerGenerateRequest(BaseModel):
    question: str = Field(..., min_length=5, max_length=500)
    job_title: str | None = Field(default=None, max_length=200)
    company: str | None = Field(default=None, max_length=200)
    job_description: str = Field(..., min_length=10, max_length=50000)
    required_skills: list[str] = Field(default_factory=list)
    profile_skills: list[str] = Field(default_factory=list)
    education: str | None = Field(default=None, max_length=300)
    redacted_resume_text: str | None = Field(default=None, max_length=30000)


class AnswerGenerateResponse(BaseModel):
    question: str
    category: str
    requires_manual_input: bool
    draft_answer: str
    grounded_skills: list[str]
    warning: str | None = None
