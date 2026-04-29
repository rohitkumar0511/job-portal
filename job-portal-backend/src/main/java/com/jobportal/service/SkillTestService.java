package com.jobportal.service;

import com.jobportal.model.Job;
import com.jobportal.model.ProctoringEvent;
import com.jobportal.model.ProctoringEventType;
import com.jobportal.model.ProctoringLogRequest;
import com.jobportal.model.SkillTestAttempt;
import com.jobportal.model.SkillTestEligibilityResponse;
import com.jobportal.model.SkillTestReport;
import com.jobportal.model.SkillTestStatus;
import com.jobportal.model.StartSkillTestRequest;
import com.jobportal.model.StartSkillTestResponse;
import com.jobportal.model.SubmitSkillTestRequest;
import com.jobportal.model.TestAnswerRequest;
import com.jobportal.model.TestQuestion;
import com.jobportal.repository.JobRepository;
import com.jobportal.repository.ProctoringEventRepository;
import com.jobportal.repository.SkillTestAttemptRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class SkillTestService {
    public static final int PASS_PERCENTAGE = 70;
    public static final int MAX_ATTEMPTS = 3;
    public static final int TIME_LIMIT_MINUTES = 10;

    private final JobRepository jobRepository;
    private final SkillTestAttemptRepository attemptRepository;
    private final ProctoringEventRepository eventRepository;

    public SkillTestService(JobRepository jobRepository,
                            SkillTestAttemptRepository attemptRepository,
                            ProctoringEventRepository eventRepository) {
        this.jobRepository = jobRepository;
        this.attemptRepository = attemptRepository;
        this.eventRepository = eventRepository;
    }

    public StartSkillTestResponse start(StartSkillTestRequest request) {
        Job job = jobRepository.findById(request.jobId())
                .orElseThrow(() -> new IllegalArgumentException("Job not found"));
        int attemptCount = attemptRepository.countByJobIdAndCandidateEmailIgnoreCase(request.jobId(), request.candidateEmail());
        if (attemptCount >= MAX_ATTEMPTS) {
            throw new IllegalArgumentException("Maximum test attempts reached for this job");
        }

        SkillTestAttempt attempt = new SkillTestAttempt();
        attempt.setJobId(job.getId());
        attempt.setCandidateEmail(request.candidateEmail());
        attempt.setAttemptNumber(attemptCount + 1);
        attempt.setPassPercentage(PASS_PERCENTAGE);
        attempt.setTotalQuestions(buildAnswerKey(job).size());
        attempt.setStartedAt(LocalDateTime.now());
        attempt.setExpiresAt(attempt.getStartedAt().plusMinutes(TIME_LIMIT_MINUTES));
        attempt.setStatus(SkillTestStatus.IN_PROGRESS);
        SkillTestAttempt saved = attemptRepository.save(attempt);

        log(saved.getId(), ProctoringEventType.WEBCAM_STARTED, "Skill test started with proctoring enabled.");
        return new StartSkillTestResponse(
                saved.getId(),
                saved.getJobId(),
                saved.getCandidateEmail(),
                saved.getAttemptNumber(),
                TIME_LIMIT_MINUTES,
                PASS_PERCENTAGE,
                saved.getExpiresAt(),
                buildQuestions(job)
        );
    }

    public SkillTestAttempt submit(Long attemptId, SubmitSkillTestRequest request) {
        SkillTestAttempt attempt = attemptRepository.findById(attemptId)
                .orElseThrow(() -> new IllegalArgumentException("Test attempt not found"));
        if (attempt.getStatus() != SkillTestStatus.IN_PROGRESS) {
            return attempt;
        }

        Job job = jobRepository.findById(attempt.getJobId())
                .orElseThrow(() -> new IllegalArgumentException("Job not found"));

        saveLogs(attemptId, request.logs());
        if (LocalDateTime.now().isAfter(attempt.getExpiresAt())) {
            log(attemptId, ProctoringEventType.TIME_EXPIRED, "Candidate submitted after the time limit.");
        }

        Map<String, String> answerKey = buildAnswerKey(job);
        Map<String, String> answers = request.answers() == null ? Map.of() : request.answers().stream()
                .collect(Collectors.toMap(TestAnswerRequest::questionId, TestAnswerRequest::answer, (first, second) -> second));
        int correct = (int) answerKey.entrySet().stream()
                .filter(entry -> entry.getValue().equalsIgnoreCase(answers.getOrDefault(entry.getKey(), "")))
                .count();
        int score = Math.round((correct * 100f) / answerKey.size());

        attempt.setCorrectAnswers(correct);
        attempt.setTotalQuestions(answerKey.size());
        attempt.setScore(score);
        attempt.setStatus(score >= PASS_PERCENTAGE ? SkillTestStatus.PASSED : SkillTestStatus.FAILED);
        attempt.setSubmittedAt(LocalDateTime.now());
        attempt.setProctoringSummary(buildProctoringSummary(attemptId));
        SkillTestAttempt saved = attemptRepository.save(attempt);
        log(attemptId, ProctoringEventType.TEST_SUBMITTED, "Skill test submitted with score " + score + "%.");
        return saved;
    }

    public void log(Long attemptId, ProctoringEventType eventType, String message) {
        ProctoringEvent event = new ProctoringEvent();
        event.setAttemptId(attemptId);
        event.setEventType(eventType);
        event.setMessage(message);
        event.setCreatedAt(LocalDateTime.now());
        eventRepository.save(event);
    }

    public void saveLogs(Long attemptId, List<ProctoringLogRequest> logs) {
        if (logs == null) {
            return;
        }
        logs.forEach(log -> log(attemptId, log.eventType(), log.message()));
    }

    public SkillTestEligibilityResponse eligibility(Long jobId, String candidateEmail) {
        int attemptCount = attemptRepository.countByJobIdAndCandidateEmailIgnoreCase(jobId, candidateEmail);
        Optional<SkillTestAttempt> passed = attemptRepository
                .findTopByJobIdAndCandidateEmailIgnoreCaseAndStatusOrderBySubmittedAtDesc(jobId, candidateEmail, SkillTestStatus.PASSED);
        if (passed.isPresent()) {
            SkillTestAttempt attempt = passed.get();
            return new SkillTestEligibilityResponse(true, attempt.getStatus(), attempt.getScore(), attemptCount, MAX_ATTEMPTS,
                    "Eligibility test passed. Application unlocked.", attempt.getId());
        }

        Optional<SkillTestAttempt> latest = attemptRepository.findTopByJobIdAndCandidateEmailIgnoreCaseOrderByStartedAtDesc(jobId, candidateEmail);
        String message = attemptCount >= MAX_ATTEMPTS
                ? "Retry limit reached. Contact recruiter for manual review."
                : "Pass the proctored eligibility test to unlock the application form.";
        return latest
                .map(attempt -> new SkillTestEligibilityResponse(false, attempt.getStatus(), attempt.getScore(), attemptCount, MAX_ATTEMPTS, message, attempt.getId()))
                .orElseGet(() -> new SkillTestEligibilityResponse(false, null, 0, 0, MAX_ATTEMPTS, message, null));
    }

    public boolean hasPassed(Long jobId, String candidateEmail, Long attemptId) {
        Optional<SkillTestAttempt> passed = attemptRepository
                .findTopByJobIdAndCandidateEmailIgnoreCaseAndStatusOrderBySubmittedAtDesc(jobId, candidateEmail, SkillTestStatus.PASSED);
        return passed.filter(attempt -> attemptId == null || attempt.getId().equals(attemptId)).isPresent();
    }

    public Optional<SkillTestAttempt> findAttempt(Long id) {
        return attemptRepository.findById(id);
    }

    public SkillTestReport report(Long attemptId) {
        SkillTestAttempt attempt = attemptRepository.findById(attemptId)
                .orElseThrow(() -> new IllegalArgumentException("Test attempt not found"));
        return new SkillTestReport(attempt, eventRepository.findByAttemptIdOrderByCreatedAtAsc(attemptId));
    }

    public List<SkillTestReport> recruiterReports(String recruiterEmail) {
        List<Long> jobIds = jobRepository.findByRecruiterEmailIgnoreCase(recruiterEmail).stream()
                .map(Job::getId)
                .toList();
        if (jobIds.isEmpty()) {
            return List.of();
        }
        return attemptRepository.findByJobIdInOrderByStartedAtDesc(jobIds).stream()
                .map(attempt -> new SkillTestReport(attempt, eventRepository.findByAttemptIdOrderByCreatedAtAsc(attempt.getId())))
                .toList();
    }

    private List<TestQuestion> buildQuestions(Job job) {
        return buildQuestionBank(job).stream()
                .map(question -> new TestQuestion(question.id(), question.question(), question.options()))
                .toList();
    }

    private Map<String, String> buildAnswerKey(Job job) {
        Map<String, String> answerKey = new LinkedHashMap<>();
        buildQuestionBank(job).forEach(question -> answerKey.put(question.id(), question.correctAnswer()));
        return answerKey;
    }

    private List<QuestionDefinition> buildQuestionBank(Job job) {
        List<String> skills = job.getSkills() == null || job.getSkills().isEmpty() ? List.of(job.getCategory()) : job.getSkills();
        List<QuestionDefinition> questions = new ArrayList<>();
        String primarySkill = skills.get(0);
        String secondarySkill = skills.size() > 1 ? skills.get(1) : job.getCategory();
        String seniority = job.getExperience().toLowerCase(Locale.ROOT).contains("0-1") ? "foundation" : "production";

        questions.add(new QuestionDefinition("role-fit",
                "Which responsibility best matches the " + job.getTitle() + " role?",
                List.of("Writing unrelated marketing copy", "Delivering " + primarySkill + " work for user-facing requirements", "Managing payroll only", "Replacing all team processes"),
                "Delivering " + primarySkill + " work for user-facing requirements"));
        questions.add(new QuestionDefinition("primary-skill",
                "For this role, where should " + primarySkill + " be applied first?",
                List.of("In the core job deliverables", "Only after hiring is complete", "Only in payroll reports", "Never in this role"),
                "In the core job deliverables"));
        questions.add(new QuestionDefinition("quality",
                "What is the best way to prove " + secondarySkill + " quality before delivery?",
                List.of("Skip validation", "Use reviews, tests, or measurable acceptance criteria", "Hide issues from the team", "Change scope without approval"),
                "Use reviews, tests, or measurable acceptance criteria"));
        questions.add(new QuestionDefinition("experience",
                "This " + seniority + " level role expects which behavior?",
                List.of("Ask for clarification and communicate risks early", "Avoid documenting decisions", "Ignore deadlines", "Share confidential data publicly"),
                "Ask for clarification and communicate risks early"));
        questions.add(new QuestionDefinition("ethics",
                "During a proctored hiring test, what should a candidate do?",
                List.of("Use unauthorized help", "Switch tabs repeatedly", "Work independently and follow instructions", "Copy answers from another source"),
                "Work independently and follow instructions"));
        return questions;
    }

    private String buildProctoringSummary(Long attemptId) {
        Map<ProctoringEventType, Long> counts = eventRepository.findByAttemptIdOrderByCreatedAtAsc(attemptId).stream()
                .collect(Collectors.groupingBy(ProctoringEvent::getEventType, Collectors.counting()));
        if (counts.isEmpty()) {
            return "No suspicious activity recorded.";
        }
        return counts.entrySet().stream()
                .sorted(Comparator.comparing(entry -> entry.getKey().name()))
                .map(entry -> entry.getKey().name() + ": " + entry.getValue())
                .collect(Collectors.joining(", "));
    }

    private record QuestionDefinition(String id, String question, List<String> options, String correctAnswer) {
    }
}
