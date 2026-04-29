# AI Resume Analyzer Service

FastAPI microservice for resume parsing, NLP-style skill extraction, ATS scoring, and job matching.

## Run

```bash
cd ai-resume-service
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload --port 8001
```

Spring Boot calls this service at `AI_RESUME_SERVICE_URL`, defaulting to `http://localhost:8001`.

The service uses PDF/DOCX parsers and TF-IDF cosine similarity. spaCy is optional; if `en_core_web_sm` is installed, entity extraction is used as an extra signal.
