from __future__ import annotations

import json
import re
from dataclasses import dataclass
from io import BytesIO
from typing import Any

from fastapi import FastAPI, File, Form, UploadFile
from pydantic import BaseModel

try:
    from pypdf import PdfReader
except Exception:  # pragma: no cover
    PdfReader = None

try:
    import docx
except Exception:  # pragma: no cover
    docx = None

try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity
except Exception:  # pragma: no cover
    TfidfVectorizer = None
    cosine_similarity = None

try:
    import spacy
except Exception:  # pragma: no cover
    spacy = None

app = FastAPI(title="AI Resume Analyzer", version="1.0.0")

SKILL_DICTIONARY = {
    "react", "javascript", "typescript", "tailwind", "java", "spring boot", "rest",
    "sql", "mysql", "postgresql", "python", "fastapi", "flask", "docker", "git",
    "figma", "power bi", "excel", "communication", "screening", "ats", "research",
    "prototyping", "data analysis", "machine learning", "nlp", "bert", "spacy",
}

STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "in", "is",
    "of", "on", "or", "that", "the", "to", "with", "using", "will", "you",
}

nlp = None
if spacy is not None:
    try:
        nlp = spacy.load("en_core_web_sm")
    except Exception:
        nlp = None


@dataclass
class JobPayload:
    id: int
    title: str
    company: str
    location: str
    experience: str
    description: str
    skills: list[str]


class MockQuestionRequest(BaseModel):
    role: str
    experienceLevel: str
    interviewType: str


class MockEvaluateRequest(BaseModel):
    role: str
    experienceLevel: str
    interviewType: str
    question: str
    answerText: str
    answerSeconds: int = 0


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/analyze")
async def analyze_resume(
    file: UploadFile = File(...),
    jobs: str = Form("[]"),
    targetJobId: str = Form(""),
) -> dict[str, Any]:
    job_payloads = [JobPayload(**item) for item in json.loads(jobs or "[]")]
    target_job_id = int(targetJobId) if targetJobId else None
    content = await file.read()
    resume_text = extract_text(file.filename or "", content)
    cleaned_text = clean_text(resume_text)
    extracted_skills = extract_skills(cleaned_text)
    recommendations = rank_jobs(cleaned_text, extracted_skills, job_payloads)
    target_match = next((item for item in recommendations if item["jobId"] == target_job_id), None)
    if target_match is None and recommendations:
        target_match = recommendations[0]

    missing_skills = target_match["missingSkills"] if target_match else []
    ats_score = target_match["matchScore"] if target_match else 0
    return {
        "atsScore": ats_score,
        "extractedSkills": extracted_skills,
        "missingSkills": missing_skills,
        "suggestions": build_suggestions(missing_skills, extracted_skills),
        "recommendedJobs": recommendations[:10],
    }


@app.post("/mock-interview/questions")
def mock_questions(payload: MockQuestionRequest) -> dict[str, list[str]]:
    role = payload.role.strip() or "Software Developer"
    level = payload.experienceLevel.strip() or "Entry"
    interview_type = payload.interviewType.upper()
    questions: list[str] = []
    if interview_type in {"HR", "MIXED"}:
        questions.append(f"Tell me about yourself and why you are targeting {role} roles.")
    if interview_type in {"TECHNICAL", "MIXED"}:
        questions.append(f"What are the most important technical skills for a {level} {role}, and how have you used them?")
        questions.append(f"Describe a {role} project where you made a technical decision and explain the tradeoffs.")
    if interview_type in {"BEHAVIORAL", "MIXED"}:
        questions.append("Tell me about a time you handled conflict, feedback, or a missed deadline.")
    if interview_type in {"CODING", "MIXED"}:
        questions.append("Walk through how you would solve a coding problem, including edge cases and time complexity.")
    while len(questions) < 5:
        questions.append(f"What makes you a strong fit for this {role} position?")
    return {"questions": questions[:6]}


@app.post("/mock-interview/evaluate")
def evaluate_mock_answer(payload: MockEvaluateRequest) -> dict[str, Any]:
    answer = clean_text(payload.answerText)
    keywords = expected_keywords(payload.role, payload.interviewType)
    matched = [keyword for keyword in keywords if keyword in answer]
    keyword_score = round(len(matched) * 100 / max(1, len(keywords)))
    word_count = len(answer.split())
    filler_count = len(re.findall(r"\b(um|uh|maybe|basically|actually|like)\b", answer))
    relevance = clamp(35 + keyword_score // 2 + (15 if payload.role.split()[0].lower() in answer else 0))
    technical = clamp(45 + keyword_score // 2 if payload.interviewType.upper() in {"TECHNICAL", "CODING", "MIXED"} else 60 + keyword_score // 4)
    clarity = clamp(35 if word_count < 20 else min(90, 62 + word_count // 8))
    confidence = clamp(72 - filler_count * 8 + (8 if re.search(r"\bi (built|led|created|improved)\b", answer) else 0))
    structure = clamp((25 if re.search(r"\bfirst|problem|situation\b", answer) else 0) + (25 if "because" in answer else 0) + (35 if re.search(r"\bresult|impact|outcome\b", answer) else 20))
    grammar = clamp(82 - max(0, filler_count - 1) * 5)
    time_score = clamp(60 if payload.answerSeconds <= 0 else 45 if payload.answerSeconds < 20 else 88 if payload.answerSeconds <= 150 else 65)
    total = round(relevance * .20 + technical * .20 + clarity * .15 + confidence * .10 + keyword_score * .15 + structure * .10 + grammar * .05 + time_score * .05)
    return {
        "relevanceScore": relevance,
        "technicalScore": technical,
        "clarityScore": clarity,
        "confidenceScore": confidence,
        "keywordScore": keyword_score,
        "structureScore": structure,
        "grammarScore": grammar,
        "timeScore": time_score,
        "totalScore": total,
        "feedback": "Strong answer with good role coverage." if total >= 80 else "Add clearer structure, specific examples, measurable impact, and more role keywords.",
        "expectedKeywords": keywords,
    }


def extract_text(filename: str, content: bytes) -> str:
    lower_name = filename.lower()
    if lower_name.endswith(".pdf") and PdfReader is not None:
        reader = PdfReader(BytesIO(content))
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    if lower_name.endswith(".docx") and docx is not None:
        document = docx.Document(BytesIO(content))
        return "\n".join(paragraph.text for paragraph in document.paragraphs)
    return content.decode("utf-8", errors="ignore")


def clean_text(text: str) -> str:
    text = text.lower()
    text = re.sub(r"[^a-z0-9+#.\s-]", " ", text)
    tokens = [token for token in text.split() if token not in STOPWORDS and len(token) > 1]
    return " ".join(tokens)


def extract_skills(text: str) -> list[str]:
    skills = {skill for skill in SKILL_DICTIONARY if skill in text}
    if nlp is not None:
        doc = nlp(text[:100_000])
        for entity in doc.ents:
            value = entity.text.strip().lower()
            if value in SKILL_DICTIONARY:
                skills.add(value)
    return sorted(skills)


def rank_jobs(resume_text: str, resume_skills: list[str], jobs: list[JobPayload]) -> list[dict[str, Any]]:
    semantic_scores = semantic_similarity(resume_text, jobs)
    ranked = []
    resume_skill_set = {skill.lower() for skill in resume_skills}
    for index, job in enumerate(jobs):
        required = [skill for skill in (job.skills or []) if skill]
        matching = [skill for skill in required if skill.lower() in resume_skill_set or skill.lower() in resume_text]
        missing = [skill for skill in required if skill not in matching]
        skill_score = round((len(matching) / len(required)) * 70) if required else 35
        semantic_score = round(semantic_scores[index] * 20)
        experience_score = 10 if re.search(r"\b\d+\+?\s*(years?|yrs?)\b|experience", resume_text) else 4
        score = min(100, skill_score + semantic_score + experience_score)
        ranked.append({
            "jobId": job.id,
            "title": job.title,
            "company": job.company,
            "location": job.location,
            "matchScore": score,
            "matchingSkills": matching,
            "missingSkills": missing,
        })
    return sorted(ranked, key=lambda item: item["matchScore"], reverse=True)


def semantic_similarity(resume_text: str, jobs: list[JobPayload]) -> list[float]:
    if not jobs:
        return []
    job_docs = [
        clean_text(f"{job.title} {job.description} {' '.join(job.skills or [])} {job.experience}")
        for job in jobs
    ]
    if TfidfVectorizer is None or cosine_similarity is None:
        resume_tokens = set(resume_text.split())
        return [
            len(resume_tokens.intersection(set(doc.split()))) / max(1, len(set(doc.split())))
            for doc in job_docs
        ]
    matrix = TfidfVectorizer(ngram_range=(1, 2), max_features=4000).fit_transform([resume_text, *job_docs])
    return cosine_similarity(matrix[0:1], matrix[1:]).flatten().tolist()


def build_suggestions(missing_skills: list[str], extracted_skills: list[str]) -> list[str]:
    suggestions = []
    if missing_skills:
        suggestions.append(f"Add evidence for missing skills: {', '.join(missing_skills[:6])}.")
        suggestions.append("Include measurable project outcomes under each relevant skill.")
    if len(extracted_skills) < 5:
        suggestions.append("Add a dedicated skills section with technologies, tools, databases, and frameworks.")
    suggestions.append("Mirror important job-description keywords naturally in summary, projects, and experience.")
    return suggestions


def expected_keywords(role: str, interview_type: str) -> list[str]:
    words = {token for token in clean_text(role).split() if len(token) > 2}
    words.update({"project", "problem", "solution", "impact", "team", "result"})
    if interview_type.upper() in {"TECHNICAL", "CODING", "MIXED"}:
        words.update({"api", "database", "testing", "performance", "security", "complexity", "architecture"})
    if interview_type.upper() in {"HR", "BEHAVIORAL", "MIXED"}:
        words.update({"communication", "ownership", "collaboration", "feedback", "learning"})
    return sorted(words)


def clamp(value: int) -> int:
    return max(0, min(100, value))
