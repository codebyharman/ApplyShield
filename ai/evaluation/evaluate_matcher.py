"""Offline evaluation harness for ApplyShield's Resume Matcher."""
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[2] / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from app.services.resume_matcher import match_resume_to_job  # noqa: E402

BENCHMARK_CASES = [
    {
        "name": "Strong AI Engineer match",
        "job_description": "AI Engineer with Python, FastAPI, PostgreSQL, Docker, and Machine Learning.",
        "required_skills": ["Python", "FastAPI", "PostgreSQL", "Docker", "Machine Learning"],
        "resume_text": (
            "Built production REST APIs with Python and FastAPI backed by PostgreSQL.\n"
            "Containerized Machine Learning inference pipelines using Docker."
        ),
        "expected_min_score": 70.0,
    },
    {
        "name": "Partial match with missing skills",
        "job_description": "Backend Engineer requiring Python, Kubernetes, Go, and AWS.",
        "required_skills": ["Python", "Kubernetes", "Go", "AWS"],
        "resume_text": "Developed automation scripts in Python and built SQLite tools.",
        "expected_max_score": 50.0,
    },
]


def run_evaluation() -> None:
    for case in BENCHMARK_CASES:
        res = match_resume_to_job(
            resume_text=case["resume_text"],
            job_description=case["job_description"],
            required_skills=case["required_skills"],
        )
        print(f"[{case['name']}] overall={res.overall_score}% missing={res.missing_skills}")
        if "expected_min_score" in case:
            assert res.overall_score >= case["expected_min_score"]
        if "expected_max_score" in case:
            assert res.overall_score <= case["expected_max_score"]
    print("All AI evaluation checks passed.")


if __name__ == "__main__":
    run_evaluation()
