CREATE TYPE user_role AS ENUM ('JOB_SEEKER', 'RECRUITER', 'ADMIN');
CREATE TYPE application_status AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

CREATE TABLE app_user (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(140) NOT NULL UNIQUE,
    password VARCHAR(120) NOT NULL,
    role VARCHAR(40) NOT NULL,
    phone VARCHAR(30),
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
    education VARCHAR(180),
    experience VARCHAR(180),
    profile_photo_url VARCHAR(500),
    resume_uploaded BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE app_user_skills (
    app_user_id BIGINT NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    skills VARCHAR(80)
);

CREATE TABLE job (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(120) NOT NULL,
    company VARCHAR(120) NOT NULL,
    location VARCHAR(80) NOT NULL,
    type VARCHAR(40) NOT NULL,
    category VARCHAR(80) NOT NULL,
    salary_min INTEGER CHECK (salary_min >= 0),
    salary_max INTEGER CHECK (salary_max >= 0),
    experience VARCHAR(80) NOT NULL,
    description VARCHAR(1000) NOT NULL,
    recruiter_email VARCHAR(140),
    posted_date DATE,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE job_skills (
    job_id BIGINT NOT NULL REFERENCES job(id) ON DELETE CASCADE,
    skill VARCHAR(80) NOT NULL
);

CREATE TABLE job_application (
    id BIGSERIAL PRIMARY KEY,
    job_id BIGINT NOT NULL REFERENCES job(id),
    candidate_name VARCHAR(120) NOT NULL,
    email VARCHAR(140) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    resume_link VARCHAR(500) NOT NULL,
    cover_letter VARCHAR(1000),
    status VARCHAR(40) NOT NULL DEFAULT 'PENDING',
    test_attempt_id BIGINT,
    test_score INTEGER,
    proctoring_summary VARCHAR(500),
    applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE skill_test_attempt (
    id BIGSERIAL PRIMARY KEY,
    job_id BIGINT NOT NULL REFERENCES job(id),
    candidate_email VARCHAR(140) NOT NULL,
    attempt_number INTEGER NOT NULL,
    score INTEGER NOT NULL DEFAULT 0,
    total_questions INTEGER NOT NULL DEFAULT 0,
    correct_answers INTEGER NOT NULL DEFAULT 0,
    pass_percentage INTEGER NOT NULL DEFAULT 70,
    status VARCHAR(40) NOT NULL DEFAULT 'IN_PROGRESS',
    started_at TIMESTAMP NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    submitted_at TIMESTAMP,
    proctoring_summary VARCHAR(500)
);

CREATE TABLE proctoring_event (
    id BIGSERIAL PRIMARY KEY,
    attempt_id BIGINT NOT NULL REFERENCES skill_test_attempt(id) ON DELETE CASCADE,
    event_type VARCHAR(60) NOT NULL,
    message VARCHAR(500),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_job_recruiter_email ON job (recruiter_email);
CREATE INDEX idx_application_email ON job_application (email);
CREATE INDEX idx_application_job_id ON job_application (job_id);
CREATE INDEX idx_skill_test_candidate ON skill_test_attempt (job_id, candidate_email);
CREATE INDEX idx_proctoring_attempt ON proctoring_event (attempt_id);

CREATE TABLE resume_analysis (
    id BIGSERIAL PRIMARY KEY,
    candidate_email VARCHAR(140),
    file_name VARCHAR(180),
    target_job_id BIGINT REFERENCES job(id),
    ats_score INTEGER NOT NULL DEFAULT 0,
    analyzed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE resume_extracted_skills (
    analysis_id BIGINT NOT NULL REFERENCES resume_analysis(id) ON DELETE CASCADE,
    skill VARCHAR(80) NOT NULL
);

CREATE TABLE resume_missing_skills (
    analysis_id BIGINT NOT NULL REFERENCES resume_analysis(id) ON DELETE CASCADE,
    skill VARCHAR(80) NOT NULL
);

CREATE TABLE resume_suggestions (
    analysis_id BIGINT NOT NULL REFERENCES resume_analysis(id) ON DELETE CASCADE,
    suggestion VARCHAR(300) NOT NULL
);

CREATE TABLE job_match_score (
    id BIGSERIAL PRIMARY KEY,
    analysis_id BIGINT NOT NULL REFERENCES resume_analysis(id) ON DELETE CASCADE,
    job_id BIGINT NOT NULL REFERENCES job(id),
    match_score INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE job_match_skills (
    match_id BIGINT NOT NULL REFERENCES job_match_score(id) ON DELETE CASCADE,
    skill VARCHAR(80) NOT NULL
);

CREATE TABLE job_match_missing_skills (
    match_id BIGINT NOT NULL REFERENCES job_match_score(id) ON DELETE CASCADE,
    skill VARCHAR(80) NOT NULL
);

CREATE INDEX idx_resume_analysis_candidate ON resume_analysis (candidate_email);
CREATE INDEX idx_job_match_analysis ON job_match_score (analysis_id);

CREATE TABLE chat_room (
    id BIGSERIAL PRIMARY KEY,
    application_id BIGINT NOT NULL UNIQUE REFERENCES job_application(id) ON DELETE CASCADE,
    job_id BIGINT NOT NULL REFERENCES job(id),
    recruiter_email VARCHAR(140) NOT NULL,
    job_seeker_email VARCHAR(140) NOT NULL,
    candidate_name VARCHAR(120),
    job_title VARCHAR(160),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_message_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE chat_message (
    id BIGSERIAL PRIMARY KEY,
    room_id BIGINT NOT NULL REFERENCES chat_room(id) ON DELETE CASCADE,
    sender_email VARCHAR(140) NOT NULL,
    recipient_email VARCHAR(140) NOT NULL,
    content VARCHAR(2000),
    file_name VARCHAR(180),
    file_url VARCHAR(500),
    content_type VARCHAR(100),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    read_at TIMESTAMP
);

CREATE INDEX idx_chat_room_recruiter ON chat_room (recruiter_email);
CREATE INDEX idx_chat_room_seeker ON chat_room (job_seeker_email);
CREATE INDEX idx_chat_message_room ON chat_message (room_id, created_at);
CREATE INDEX idx_chat_message_unread ON chat_message (room_id, recipient_email, read_at);

CREATE TABLE verification_token (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(140) NOT NULL,
    token_hash VARCHAR(96) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    used_at TIMESTAMP
);

CREATE TABLE login_otp (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(140) NOT NULL,
    otp_hash VARCHAR(96) NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 5,
    expires_at TIMESTAMP NOT NULL,
    used_at TIMESTAMP
);

CREATE TABLE resume_authenticity_check (
    id BIGSERIAL PRIMARY KEY,
    candidate_email VARCHAR(140) NOT NULL,
    file_name VARCHAR(160),
    authenticity_score INTEGER NOT NULL DEFAULT 0,
    suspicious BOOLEAN NOT NULL DEFAULT FALSE,
    checked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE resume_authenticity_check_flags (
    resume_authenticity_check_id BIGINT NOT NULL REFERENCES resume_authenticity_check(id) ON DELETE CASCADE,
    flags VARCHAR(300)
);

CREATE TABLE resume_authenticity_check_suggestions (
    resume_authenticity_check_id BIGINT NOT NULL REFERENCES resume_authenticity_check(id) ON DELETE CASCADE,
    suggestions VARCHAR(300)
);

CREATE INDEX idx_verification_token_hash ON verification_token (token_hash);
CREATE INDEX idx_login_otp_email ON login_otp (email, used_at);
CREATE INDEX idx_resume_auth_candidate ON resume_authenticity_check (candidate_email, checked_at);
CREATE INDEX idx_resume_auth_suspicious ON resume_authenticity_check (suspicious);

CREATE TABLE interview_slot (
    id BIGSERIAL PRIMARY KEY,
    job_id BIGINT NOT NULL REFERENCES job(id),
    application_id BIGINT REFERENCES job_application(id),
    recruiter_email VARCHAR(140) NOT NULL,
    candidate_email VARCHAR(140),
    candidate_name VARCHAR(120),
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    meeting_link VARCHAR(500),
    calendar_provider VARCHAR(80),
    calendar_event_id VARCHAR(160),
    recruiter_notes VARCHAR(1000),
    status VARCHAR(40) NOT NULL DEFAULT 'AVAILABLE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_interview_recruiter ON interview_slot (recruiter_email, start_time);
CREATE INDEX idx_interview_candidate ON interview_slot (candidate_email, start_time);
CREATE INDEX idx_interview_job_status ON interview_slot (job_id, status, start_time);
CREATE INDEX idx_interview_application ON interview_slot (application_id, status);

CREATE TABLE mock_interview_session (
    id BIGSERIAL PRIMARY KEY,
    candidate_email VARCHAR(140),
    role VARCHAR(120),
    experience_level VARCHAR(80),
    interview_type VARCHAR(40),
    status VARCHAR(40) NOT NULL DEFAULT 'IN_PROGRESS',
    overall_score INTEGER NOT NULL DEFAULT 0,
    confidence_score INTEGER NOT NULL DEFAULT 0,
    communication_score INTEGER NOT NULL DEFAULT 0,
    technical_score INTEGER NOT NULL DEFAULT 0,
    time_management_score INTEGER NOT NULL DEFAULT 0,
    summary_feedback VARCHAR(1000),
    started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP
);

CREATE TABLE mock_interview_session_strengths (
    mock_interview_session_id BIGINT NOT NULL REFERENCES mock_interview_session(id) ON DELETE CASCADE,
    strengths VARCHAR(300)
);

CREATE TABLE mock_interview_session_weaknesses (
    mock_interview_session_id BIGINT NOT NULL REFERENCES mock_interview_session(id) ON DELETE CASCADE,
    weaknesses VARCHAR(300)
);

CREATE TABLE mock_interview_session_suggestions (
    mock_interview_session_id BIGINT NOT NULL REFERENCES mock_interview_session(id) ON DELETE CASCADE,
    suggestions VARCHAR(300)
);

CREATE TABLE mock_interview_answer (
    id BIGSERIAL PRIMARY KEY,
    session_id BIGINT NOT NULL REFERENCES mock_interview_session(id) ON DELETE CASCADE,
    question_index INTEGER NOT NULL,
    question VARCHAR(1000),
    answer_text VARCHAR(5000),
    answer_seconds INTEGER NOT NULL DEFAULT 0,
    relevance_score INTEGER NOT NULL DEFAULT 0,
    technical_score INTEGER NOT NULL DEFAULT 0,
    clarity_score INTEGER NOT NULL DEFAULT 0,
    confidence_score INTEGER NOT NULL DEFAULT 0,
    keyword_score INTEGER NOT NULL DEFAULT 0,
    structure_score INTEGER NOT NULL DEFAULT 0,
    grammar_score INTEGER NOT NULL DEFAULT 0,
    time_score INTEGER NOT NULL DEFAULT 0,
    total_score INTEGER NOT NULL DEFAULT 0,
    feedback VARCHAR(1000)
);

CREATE TABLE mock_interview_answer_expected_keywords (
    mock_interview_answer_id BIGINT NOT NULL REFERENCES mock_interview_answer(id) ON DELETE CASCADE,
    expected_keywords VARCHAR(80)
);

CREATE INDEX idx_mock_session_candidate ON mock_interview_session (candidate_email, started_at);
CREATE INDEX idx_mock_answer_session ON mock_interview_answer (session_id, question_index);
