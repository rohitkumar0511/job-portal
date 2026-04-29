# AI Mock Interview System

## Workflow
1. Candidate selects role, experience level, and interview type.
2. Backend requests questions from the Python AI service or falls back to Java question generation.
3. Candidate answers with text or browser Web Speech API voice transcription.
4. Each answer is evaluated for relevance, technical accuracy, clarity, confidence, keyword coverage, structure, grammar, and timing.
5. Candidate completes the session and sees aggregate score, strengths, weaknesses, suggestions, and history.

## Architecture
- React: interview room, timer, text/voice answer input, feedback dashboard, history.
- Spring Boot: session persistence, answer persistence, REST API, AI-service integration and fallback scoring.
- Python FastAPI: `/mock-interview/questions` and `/mock-interview/evaluate` heuristic AI endpoints. Replace internals with OpenAI, BERT, spaCy, or Whisper as needed.
- Database: `mock_interview_session`, `mock_interview_answer`, and element tables for strengths, weaknesses, suggestions, and keywords.

## Endpoints
- `POST /api/mock-interviews/start`
- `POST /api/mock-interviews/{sessionId}/answers`
- `POST /api/mock-interviews/{sessionId}/complete`
- `GET /api/mock-interviews/{sessionId}`
- `GET /api/mock-interviews/history?candidateEmail=...`

## Example Start Request
```json
{
  "candidateEmail": "seeker@jobportal.com",
  "role": "Java Spring Boot Developer",
  "experienceLevel": "1-3 years",
  "interviewType": "TECHNICAL"
}
```

## Score Formula
- Relevance: 20%
- Technical accuracy: 20%
- Communication clarity: 15%
- Confidence: 10%
- Keyword coverage: 15%
- Structure: 10%
- Grammar and fluency: 5%
- Time management: 5%

## Security and Production Rules
- Use JWT identity instead of email query/body trust.
- Rate-limit AI generation and evaluation endpoints.
- Store voice recordings only with consent, or transcribe client-side and discard audio.
- Validate answer length, session ownership, and session state.
- Move AI calls to async jobs for long-running LLM/Whisper processing.
- Store OpenAI/Google/Whisper credentials in environment secrets.
