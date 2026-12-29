import re
from app.schemas.job import AnswerGenerateRequest, AnswerGenerateResponse

RESTRICTED_PATTERNS = re.compile(
    r"\b(work\s*authorization|authorized\s+to\s+work|visa|sponsor(?:ship)?|"
    r"salary|compensation|expected\s+pay|citizenship|felony|criminal|disability|"
    r"veteran|gender|race|ethnicity|relocate)\b",
    re.IGNORECASE,
)

MOTIVATION_PATTERNS = re.compile(
    r"\b(why\s+do\s+you\s+want|why\s+this\s+company|why\s+join|interest(?:ed)?\s+in)\b",
    re.IGNORECASE,
)

SUITABILITY_PATTERNS = re.compile(
    r"\b(why\s+should\s+we\s+hire|suitable|good\s+fit|strong\s+candidate|strengths)\b",
    re.IGNORECASE,
)

TECHNICAL_PATTERNS = re.compile(
    r"\b(technical\s+experience|describe\s+a\s+project|architecture|stack|built|developed)\b",
    re.IGNORECASE,
)


def classify_question(question: str) -> str:
    if RESTRICTED_PATTERNS.search(question):
        return "restricted"
    if MOTIVATION_PATTERNS.search(question):
        return "motivation"
    if SUITABILITY_PATTERNS.search(question):
        return "suitability"
    if TECHNICAL_PATTERNS.search(question):
        return "technical_experience"
    return "general"


def _find_grounded_skills(payload: AnswerGenerateRequest) -> list[str]:
    resume_lower = (payload.redacted_resume_text or "").lower()
    profile_set = {s.strip().lower(): s.strip() for s in payload.profile_skills if s.strip()}

    grounded: list[str] = []
    for req in payload.required_skills:
        req_l = req.lower()
        if req_l in profile_set:
            grounded.append(profile_set[req_l])
        elif resume_lower and re.search(rf"(?<![a-z0-9]){re.escape(req_l)}(?![a-z0-9])", resume_lower):
            grounded.append(req)

    # Fallback to top profile skills if no overlap with required_skills was listed
    if not grounded:
        grounded = [s.strip() for s in payload.profile_skills if s.strip()][:5]

    return grounded[:6]


def generate_grounded_answer(payload: AnswerGenerateRequest) -> AnswerGenerateResponse:
    category = classify_question(payload.question)

    if category == "restricted":
        return AnswerGenerateResponse(
            question=payload.question,
            category=category,
            requires_manual_input=True,
            draft_answer="",
            grounded_skills=[],
            warning=(
                "This question involves eligibility, work authorization, compensation, or compliance. "
                "ApplyShield never fabricates these answers—please enter your own accurate response."
            ),
        )

    grounded_skills = _find_grounded_skills(payload)
    skills_phrase = ", ".join(grounded_skills) if grounded_skills else "the core technologies listed in my profile"
    role = payload.job_title or "this role"
    company = payload.company or "your team"
    edu_clause = f" With a background in {payload.education}," if payload.education else ""

    if category == "motivation":
        draft = (
            f"I am excited to apply for the {role} position at {company} because it aligns closely "
            f"with my hands-on experience in {skills_phrase}.{edu_clause} I value building reliable, "
            f"well-engineered systems and look forward to contributing to {company}'s goals."
        )
    elif category == "suitability":
        draft = (
            f"My practical experience with {skills_phrase} makes me a strong fit for the {role} role "
            f"at {company}.{edu_clause} I focus on writing maintainable, tested code and delivering "
            f"measurable results aligned with the team's requirements."
        )
    elif category == "technical_experience":
        draft = (
            f"In my recent work, I have built and delivered projects using {skills_phrase}.{edu_clause} "
            f"I am comfortable taking features from design and implementation through testing and "
            f"deployment, and I would be glad to apply that experience as a {role} at {company}."
        )
    else:
        draft = (
            f"Based on my background in {skills_phrase},{edu_clause.lower() if edu_clause else ''} "
            f"I am well-prepared to contribute to the {role} position at {company}."
        ).replace("  ", " ")

    return AnswerGenerateResponse(
        question=payload.question,
        category=category,
        requires_manual_input=False,
        draft_answer=draft,
        grounded_skills=grounded_skills,
        warning="Review and edit this draft to ensure it accurately reflects your experience before submitting.",
    )
