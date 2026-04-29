# Job Portal

A complete job portal project with a React frontend and Java Spring Boot backend.

## Features

- Search and filter jobs by keyword, location, type, and category
- Post new jobs from the frontend
- Submit candidate applications with automatic `PENDING` status
- Proctored role-based skill test before job application
- Locked Apply button until the candidate passes the test
- Webcam, full-screen, tab-switch, copy-paste, timer, and activity log monitoring
- Job seeker dashboard with animated Pending, Accepted, and Rejected status tracker
- Recruiter dashboard to view applications for their jobs and update decisions
- Recruiter skill test report with score, attempt status, and proctoring summary
- AI resume analyzer with ATS score, extracted skills, missing skills, suggestions, and job recommendations
- Real-time recruiter/job seeker chat after application acceptance
- Chat file sharing, typing indicator, online status, unread/read status, and persisted history
- Acceptance/rejection email hooks through `JavaMailSender`
- Dashboard statistics for jobs, companies, applications, and remote roles
- Spring Boot REST API with validation, CORS, JPA, H2 for local dev, and PostgreSQL/MySQL driver support

## Run Backend

```bash
cd ../job-portal-backend
mvn -Dmaven.repo.local=../.m2/repository spring-boot:run
```

The API runs on `http://localhost:8080/api`.

## Database

The backend uses H2 database with JPA for local development, and includes PostgreSQL/MySQL drivers for production configuration.

- H2 console: `http://localhost:8080/h2-console`
- JDBC URL: `jdbc:h2:file:./data/jobportal-db`
- User: `sa`
- Password: leave empty
- PostgreSQL schema: `../job-portal-backend/database/schema-postgresql.sql`

To use PostgreSQL or MySQL, update `../job-portal-backend/src/main/resources/application.properties` with the database URL, username, password, and driver.

## Run Frontend

```bash
cd ../job-portal
npm run dev
```

The frontend runs on `http://localhost:5173`.

## API Endpoints

- `GET /api/jobs`
- `GET /api/jobs/{id}`
- `POST /api/jobs`
- `PUT /api/jobs/{id}`
- `DELETE /api/jobs/{id}`
- `POST /api/applications`
- `GET /api/applications`
- `GET /api/applications?seekerEmail=seeker@jobportal.com`
- `GET /api/applications?recruiterEmail=recruiter@jobportal.com`
- `PUT /api/applications/{id}/status`
- `DELETE /api/applications/{id}`
- `POST /api/tests/start`
- `POST /api/tests/{attemptId}/logs`
- `POST /api/tests/{attemptId}/submit`
- `GET /api/tests/eligibility?jobId=1&candidateEmail=seeker@jobportal.com`
- `GET /api/tests/{attemptId}/report`
- `GET /api/tests/reports?recruiterEmail=recruiter@jobportal.com`
- `POST /api/resumes/analyze`
- `GET /api/resumes/history?candidateEmail=seeker@jobportal.com`
- `GET /api/resumes/{analysisId}/matches`
- `POST /api/chat/rooms/from-application/{applicationId}`
- `GET /api/chat/rooms?userEmail=seeker@jobportal.com`
- `GET /api/chat/rooms/{roomId}/messages?userEmail=seeker@jobportal.com`
- `POST /api/chat/rooms/{roomId}/messages`
- `POST /api/chat/rooms/{roomId}/files`
- `GET /api/chat/files/{fileName}`
- `GET /api/stats`
- `POST /api/auth/login`

## Real-Time Chat Workflow

1. Job seeker applies after passing the eligibility test.
2. Recruiter updates application status to `ACCEPTED`.
3. Backend automatically creates a private chat room for that application.
4. Recruiter and candidate can send messages, share files, and discuss interviews.
5. Messages are saved in `chat_message`; rooms are saved in `chat_room`.
6. WebSocket endpoint `/ws-chat?email=user@example.com` pushes new messages, typing events, and online/offline presence.
7. STOMP endpoint `/ws-stomp` is configured for future broker-based scaling with `/topic`, `/queue`, and `/app` prefixes.

Security rules implemented:

- Chat unlocks only for `ACCEPTED` applications.
- Users can only read/send messages in rooms where they are recruiter or job seeker.
- Recruiter ownership is derived from the job's `recruiterEmail`.
- File uploads are limited to 5 MB and common document/image types.

Chat message example:

```json
POST /api/chat/rooms/1/messages
{
  "senderEmail": "recruiter@jobportal.com",
  "content": "Can you join the technical interview tomorrow?"
}
```

WebSocket typing example:

```json
{
  "type": "TYPING",
  "roomId": 1,
  "senderEmail": "seeker@jobportal.com",
  "recipientEmail": "recruiter@jobportal.com",
  "payload": null
}
```

## AI Resume Analyzer Architecture

```text
React Resume Upload UI
  -> Spring Boot /api/resumes/analyze
  -> Python FastAPI AI service /analyze
  -> PDF/DOCX text extraction + cleaning + skill extraction + TF-IDF cosine scoring
  -> Spring Boot stores resume_analysis and job_match_score rows
  -> React shows ATS score, missing skills, suggestions, and top jobs
```

If the Python service is not running, Spring Boot uses a lightweight local analyzer so the project still works for demos.

## Run AI Resume Service

```bash
cd ../ai-resume-service
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload --port 8001
```

Optional environment variable:

```text
AI_RESUME_SERVICE_URL=http://localhost:8001
```

## Resume Analyzer API Example

Analyze a resume:

```text
POST /api/resumes/analyze?candidateEmail=seeker@jobportal.com&targetJobId=1
Content-Type: multipart/form-data
file=@resume.pdf
```

Response:

```json
{
  "analysisId": 1,
  "candidateEmail": "seeker@jobportal.com",
  "fileName": "resume.pdf",
  "atsScore": 86,
  "extractedSkills": ["React", "JavaScript", "SQL"],
  "missingSkills": ["Tailwind"],
  "suggestions": ["Add project bullets that demonstrate Tailwind."],
  "recommendedJobs": [
    {
      "jobId": 1,
      "title": "Frontend React Developer",
      "company": "NexaSoft Labs",
      "location": "Bengaluru",
      "matchScore": 86,
      "matchingSkills": ["React", "JavaScript"],
      "missingSkills": ["Tailwind"]
    }
  ],
  "analyzedAt": "2026-04-29T18:00:00"
}
```

## Matching Algorithm

- Extract text from PDF/DOCX/TXT.
- Clean text with lowercasing, punctuation removal, tokenization, and stopword removal.
- Extract skills using a curated skill dictionary and optional spaCy entities.
- Compare resume skills against each job's required skills.
- Add semantic relevance using TF-IDF cosine similarity over resume text and job description.
- Calculate score from skill match, keyword/semantic relevance, and experience signals.
- Store each recommendation with matching and missing skills.

## Proctored Skill Test Workflow

1. Job seeker selects a job.
2. The job details panel shows `Take Eligibility Test` instead of the application form.
3. Backend generates questions from job title, skills, category, and experience.
4. Frontend starts proctoring: webcam, full-screen tracking, tab-switch tracking, copy/paste blocking, timer, and activity logs.
5. Candidate submits answers.
6. Backend calculates score and stores attempt, status, attempt count, and proctoring summary.
7. Passing score unlocks `Apply Now`; failing score keeps application blocked until retry rules allow another attempt.
8. Backend still validates eligibility during `POST /api/applications`, so users cannot bypass the UI.
9. Recruiter sees application test score and proctoring summary in the dashboard.

Pass mark is `70%`; max attempts are `3`; time limit is `10` minutes.

## Proctored Test API Examples

Start a test:

```json
POST /api/tests/start
{
  "jobId": 1,
  "candidateEmail": "seeker@jobportal.com"
}
```

Response:

```json
{
  "attemptId": 1,
  "jobId": 1,
  "attemptNumber": 1,
  "timeLimitMinutes": 10,
  "passPercentage": 70,
  "questions": [
    {
      "id": "role-fit",
      "question": "Which responsibility best matches the Frontend React Developer role?",
      "options": ["Writing unrelated marketing copy", "Delivering React work for user-facing requirements"]
    }
  ]
}
```

Submit a test:

```json
POST /api/tests/1/submit
{
  "answers": [
    { "questionId": "role-fit", "answer": "Delivering React work for user-facing requirements" }
  ],
  "logs": [
    { "eventType": "WEBCAM_STARTED", "message": "Webcam permission granted." }
  ]
}
```

Apply after passing:

```json
POST /api/applications
{
  "jobId": 1,
  "candidateName": "Aarav Jobseeker",
  "email": "seeker@jobportal.com",
  "phone": "9876543210",
  "resumeLink": "https://example.com/resume.pdf",
  "coverLetter": "I passed the eligibility test.",
  "testAttemptId": 1
}
```

## Application Status API Examples

Apply for a job. The backend automatically stores `PENDING`.

```json
POST /api/applications
{
  "jobId": 1,
  "candidateName": "Aarav Jobseeker",
  "email": "seeker@jobportal.com",
  "phone": "9876543210",
  "resumeLink": "https://example.com/resume.pdf",
  "coverLetter": "I am interested in this role."
}
```

Response:

```json
{
  "id": 2,
  "jobId": 1,
  "candidateName": "Aarav Jobseeker",
  "email": "seeker@jobportal.com",
  "status": "PENDING",
  "appliedAt": "2026-04-29T17:24:10"
}
```

Recruiter updates status:

```json
PUT /api/applications/2/status
{
  "status": "ACCEPTED"
}
```

Valid statuses are `PENDING`, `ACCEPTED`, and `REJECTED`. Email is sent only for `ACCEPTED` and `REJECTED`.

## Folder Structure

```text
job-portal/
  src/
    Header/
    Pages/HomePage.tsx
    services/api.ts
job-portal-backend/
  database/schema-postgresql.sql
  src/main/java/com/jobportal/
    config/DataSeeder.java
    controller/
    model/
    repository/
    service/
  src/main/resources/application.properties
ai-resume-service/
  app.py
  requirements.txt
```

## Email Configuration

Set these environment variables before running the backend to send real email:

```text
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your-email@example.com
MAIL_PASSWORD=your-app-password
```

Without SMTP settings, status updates still work and email delivery is skipped safely.

## Security and Validation Suggestions

- Replace demo plaintext passwords with Spring Security and BCrypt.
- Use JWT/session authentication and enforce role checks on backend endpoints.
- Store recruiter ownership using user IDs instead of email strings in production.
- Add database migrations with Flyway or Liquibase.
- Sign test attempts server-side and enforce one active attempt per candidate/job.
- Move proctoring media analysis to a secure service if recordings are required.
- Encrypt or minimize sensitive proctoring data and define a retention policy.
- Rate-limit test attempts and application submissions.
- Scan uploaded resumes for malware, enforce file size/type limits, and store files outside the web root.
- Move heavy AI analysis to an async worker queue for large production workloads.
- Cache embeddings and job vectors instead of recalculating for every upload.
- Use BERT/SentenceTransformers embeddings for stronger semantic matching when GPU/CPU budget allows.
- Use Redis/RabbitMQ-backed WebSocket messaging for multi-instance chat scaling.
- Add message pagination and object storage/S3 for production file sharing.
- Add push/email notifications for unread interview messages.
- Validate resume links and phone numbers more strictly.
- Move email sending to an async queue for production reliability.
