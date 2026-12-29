import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from app.schemas.job import JobMatchResponse, SkillMatchDetail


def _split_resume_lines(resume_text: str) -> list[str]:
    lines = re.split(r"(?:\r?\n)+|(?<=[.!?])\s+", resume_text)
    return [line.strip() for line in lines if len(line.strip()) >= 4]


def _tfidf_similarity(text_a: str, text_b: str) -> float:
    if not text_a.strip() or not text_b.strip():
        return 0.0
    vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
    try:
        matrix = vectorizer.fit_transform([text_a, text_b])
        score = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
        return max(0.0, min(1.0, score))
    except ValueError:
        return 0.0


def match_resume_to_job(
    resume_text: str,
    job_description: str,
    required_skills: list[str],
) -> JobMatchResponse:
    """Evaluate semantic similarity and per-skill evidence without storing resume text."""
    lines = _split_resume_lines(resume_text)
    semantic_raw = _tfidf_similarity(job_description, resume_text)
    semantic_pct = round(semantic_raw * 100.0, 1)

    skill_details: list[SkillMatchDetail] = []
    missing_skills: list[str] = []

    for skill in required_skills:
        skill_pattern = re.compile(
            rf"(?<![A-Za-z0-9]){re.escape(skill)}(?![A-Za-z0-9])", re.IGNORECASE
        )
        direct_evidence = next((line for line in lines if skill_pattern.search(line)), None)

        if direct_evidence:
            # Stronger score when the skill appears in a substantive project/experience line
            substantive_bonus = 100.0 if len(direct_evidence.split()) >= 5 else 85.0
            skill_details.append(
                SkillMatchDetail(
                    skill=skill,
                    score=substantive_bonus,
                    matched=True,
                    evidence=direct_evidence[:220],
                )
            )
        else:
            # Check semantic overlap against individual resume lines
            best_line = None
            best_sim = 0.0
            for line in lines:
                sim = _tfidf_similarity(skill, line)
                if sim > best_sim:
                    best_sim = sim
                    best_line = line

            if best_sim >= 0.30 and best_line:
                skill_details.append(
                    SkillMatchDetail(
                        skill=skill,
                        score=round(min(80.0, best_sim * 100.0), 1),
                        matched=True,
                        evidence=best_line[:220],
                    )
                )
            else:
                skill_details.append(
                    SkillMatchDetail(skill=skill, score=0.0, matched=False, evidence=None)
                )
                missing_skills.append(skill)

    if required_skills:
        avg_skill = sum(item.score for item in skill_details) / len(required_skills)
        skill_coverage = round(avg_skill, 1)
        overall = round(0.70 * skill_coverage + 0.30 * semantic_pct, 1)
    else:
        skill_coverage = semantic_pct
        overall = semantic_pct

    recommendations: list[str] = []
    if missing_skills:
        recommendations.append(
            f"Missing evidence for: {', '.join(missing_skills[:6])}. Only add skills you genuinely have."
        )
    if semantic_pct < 35.0:
        recommendations.append(
            "Tailor your project and experience bullets to reflect the job's terminology where accurate."
        )
    if not recommendations:
        recommendations.append("Strong alignment between your resume evidence and job requirements.")

    return JobMatchResponse(
        overall_score=overall,
        semantic_similarity=semantic_pct,
        skill_coverage=skill_coverage,
        matched_skills=skill_details,
        missing_skills=missing_skills,
        recommendations=recommendations,
        engine="tfidf-cosine-v1",
    )
