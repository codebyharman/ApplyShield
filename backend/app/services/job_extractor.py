import ipaddress
import re
import socket
from urllib.parse import urlparse
import httpx
from bs4 import BeautifulSoup
from app.schemas.job import JobAnalysisResult

SKILL_CATALOG = [
    "Python",
    "Java",
    "C++",
    "Go",
    "Rust",
    "JavaScript",
    "TypeScript",
    "React",
    "Next.js",
    "Node.js",
    "FastAPI",
    "Django",
    "Flask",
    "SQL",
    "PostgreSQL",
    "MySQL",
    "MongoDB",
    "Redis",
    "Docker",
    "Kubernetes",
    "AWS",
    "GCP",
    "Azure",
    "Machine Learning",
    "Deep Learning",
    "NLP",
    "PyTorch",
    "TensorFlow",
    "Scikit-learn",
    "Sentence Transformers",
    "LangChain",
    "LLM",
    "RAG",
    "Playwright",
    "Tailwind CSS",
    "Git",
    "Linux",
    "CI/CD",
    "REST API",
    "GraphQL",
]

EXPERIENCE_PATTERN = re.compile(
    r"\b(\d+\s*[-–to]+\s*\d+\s*\+?\s*years?|\d+\+\s*years?)\b", re.IGNORECASE
)
EDUCATION_PATTERN = re.compile(
    r"\b(Bachelor'?s(?:\s+degree)?|Master'?s(?:\s+degree)?|B\.?Tech|M\.?Tech|B\.?S\.?|M\.?S\.?|Ph\.?D\.?)\b",
    re.IGNORECASE,
)
LOCATION_LINE_PATTERN = re.compile(
    r"(?:location|based\s+in|office)\s*[:\-]\s*([A-Za-z0-9 ,./-]+)", re.IGNORECASE
)


def _is_disallowed_ip(ip_str: str) -> bool:
    ip_obj = ipaddress.ip_address(ip_str)
    return (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_multicast
        or ip_obj.is_reserved
        or ip_obj.is_unspecified
    )


def validate_public_url(url: str) -> str:
    """Validate that url is a public http/https URL and not targeting private/local networks."""
    parsed = urlparse(url.strip())
    if parsed.scheme not in {"http", "https"} or not parsed.hostname:
        raise ValueError("URL must use http or https with a valid hostname")

    hostname = parsed.hostname.lower()
    if hostname in {"localhost", "127.0.0.1", "::1", "0.0.0.0"} or hostname.endswith(".local"):
        raise ValueError("Local or internal hostnames are not permitted")

    try:
        # Check literal IPv4/IPv6 addresses directly
        if _is_disallowed_ip(hostname):
            raise ValueError("Private or reserved IP addresses are not permitted")
    except ValueError as exc:
        if "not permitted" in str(exc):
            raise
        # Not an IP literal; resolve DNS if available and verify all returned IPs
        try:
            infos = socket.getaddrinfo(hostname, None)
            for info in infos:
                addr = info[4][0]
                if _is_disallowed_ip(addr):
                    raise ValueError("URL resolves to a private or reserved IP address")
        except socket.gaierror:
            # Allow unresolved hostnames when raw_text is used or let httpx handle network errors
            pass

    return url.strip()


def extract_skills(text: str) -> list[str]:
    found: list[str] = []
    for skill in SKILL_CATALOG:
        pattern = re.compile(rf"(?<![A-Za-z0-9]){re.escape(skill)}(?![A-Za-z0-9])", re.IGNORECASE)
        if pattern.search(text):
            found.append(skill)
    return found


def extract_from_text(
    text: str,
    job_url: str,
    title_hint: str | None = None,
    company_hint: str | None = None,
    questions_hint: list[str] | None = None,
) -> JobAnalysisResult:
    cleaned = re.sub(r"\s+", " ", text).strip()

    exp_match = EXPERIENCE_PATTERN.search(cleaned)
    edu_match = EDUCATION_PATTERN.search(cleaned)
    loc_match = LOCATION_LINE_PATTERN.search(text)

    location = loc_match.group(1).strip() if loc_match else None
    if not location and re.search(r"\bremote\b", cleaned, re.IGNORECASE):
        location = "Remote"

    questions: list[str] = list(questions_hint or [])
    for line in text.splitlines():
        line_s = line.strip()
        if line_s.endswith("?") and 10 <= len(line_s) <= 220 and line_s not in questions:
            questions.append(line_s)

    return JobAnalysisResult(
        job_url=job_url,
        company=company_hint,
        job_title=title_hint,
        location=location,
        experience=exp_match.group(1) if exp_match else None,
        education=edu_match.group(1) if edu_match else None,
        job_description=cleaned[:8000],
        required_skills=extract_skills(cleaned),
        application_questions=questions[:15],
    )


def extract_from_html(html: str, job_url: str) -> JobAnalysisResult:
    soup = BeautifulSoup(html, "html.parser")

    h1 = soup.find("h1")
    title_tag = soup.find("title")
    title_hint = (
        h1.get_text(" ", strip=True)
        if h1 and h1.get_text(strip=True)
        else (title_tag.get_text(" ", strip=True) if title_tag else None)
    )

    og_site = soup.find("meta", attrs={"property": "og:site_name"})
    company_hint = (
        og_site.get("content", "").strip()
        if og_site and og_site.get("content")
        else urlparse(job_url).hostname
    )

    questions_hint: list[str] = []
    for label in soup.find_all("label"):
        q_text = label.get_text(" ", strip=True)
        if q_text.endswith("?") and 8 <= len(q_text) <= 220:
            questions_hint.append(q_text)

    for tag in soup(["script", "style", "noscript", "nav", "footer", "header"]):
        tag.decompose()

    text = soup.get_text("\n", strip=True)
    return extract_from_text(
        text=text,
        job_url=job_url,
        title_hint=title_hint,
        company_hint=company_hint,
        questions_hint=questions_hint,
    )


def analyze_job(job_url: str, raw_text: str | None = None) -> JobAnalysisResult:
    safe_url = validate_public_url(job_url)

    if raw_text and raw_text.strip():
        return extract_from_text(
            text=raw_text.strip(),
            job_url=safe_url,
            company_hint=urlparse(safe_url).hostname,
        )

    headers = {"User-Agent": "ApplyShield-JobAnalyzer/0.1 (+privacy-first)"}
    with httpx.Client(timeout=10.0, follow_redirects=False, headers=headers) as client:
        resp = client.get(safe_url)
        resp.raise_for_status()

    return extract_from_html(resp.text, safe_url)
