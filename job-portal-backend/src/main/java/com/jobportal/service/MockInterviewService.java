package com.jobportal.service;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobportal.model.MockInterviewAnswer;
import com.jobportal.model.MockInterviewSession;
import com.jobportal.model.MockInterviewSessionResponse;
import com.jobportal.model.MockInterviewStatus;
import com.jobportal.model.MockInterviewType;
import com.jobportal.model.StartMockInterviewRequest;
import com.jobportal.model.SubmitMockAnswerRequest;
import com.jobportal.repository.MockInterviewAnswerRepository;
import com.jobportal.repository.MockInterviewSessionRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
@Transactional
public class MockInterviewService {
    private final MockInterviewSessionRepository sessionRepository;
    private final MockInterviewAnswerRepository answerRepository;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String aiServiceUrl;

    public MockInterviewService(MockInterviewSessionRepository sessionRepository,
                                MockInterviewAnswerRepository answerRepository,
                                ObjectMapper objectMapper,
                                @Value("${ai.resume.service.url:http://localhost:8001}") String aiServiceUrl) {
        this.sessionRepository = sessionRepository;
        this.answerRepository = answerRepository;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newHttpClient();
        this.aiServiceUrl = aiServiceUrl;
    }

    public MockInterviewSessionResponse start(StartMockInterviewRequest request) {
        MockInterviewSession session = new MockInterviewSession();
        session.setCandidateEmail(request.candidateEmail());
        session.setRole(request.role());
        session.setExperienceLevel(request.experienceLevel());
        session.setInterviewType(request.interviewType());
        MockInterviewSession saved = sessionRepository.save(session);
        return response(saved, generateQuestions(request.role(), request.experienceLevel(), request.interviewType()), List.of());
    }

    public MockInterviewAnswer submitAnswer(Long sessionId, SubmitMockAnswerRequest request) {
        MockInterviewSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new IllegalArgumentException("Mock interview not found"));
        MockInterviewAnswer answer = callAiEvaluate(session, request);
        if (answer == null) {
            answer = evaluateLocally(session, request);
        }
        answer.setSessionId(sessionId);
        MockInterviewAnswer saved = answerRepository.save(answer);
        updateAggregateScores(session);
        return saved;
    }

    public MockInterviewSessionResponse complete(Long sessionId) {
        MockInterviewSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new IllegalArgumentException("Mock interview not found"));
        updateAggregateScores(session);
        session.setStatus(MockInterviewStatus.COMPLETED);
        session.setCompletedAt(LocalDateTime.now());
        MockInterviewSession saved = sessionRepository.save(session);
        return byId(saved.getId());
    }

    @Transactional(readOnly = true)
    public MockInterviewSessionResponse byId(Long sessionId) {
        MockInterviewSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new IllegalArgumentException("Mock interview not found"));
        List<MockInterviewAnswer> answers = answerRepository.findBySessionIdOrderByQuestionIndexAsc(sessionId);
        return response(session, generateQuestions(session.getRole(), session.getExperienceLevel(), session.getInterviewType()), answers);
    }

    @Transactional(readOnly = true)
    public List<MockInterviewSessionResponse> history(String candidateEmail) {
        return sessionRepository.findByCandidateEmailIgnoreCaseOrderByStartedAtDesc(candidateEmail).stream()
                .map(session -> response(session, List.of(), answerRepository.findBySessionIdOrderByQuestionIndexAsc(session.getId())))
                .toList();
    }

    private void updateAggregateScores(MockInterviewSession session) {
        List<MockInterviewAnswer> answers = answerRepository.findBySessionIdOrderByQuestionIndexAsc(session.getId());
        if (answers.isEmpty()) {
            return;
        }
        session.setOverallScore(avg(answers.stream().map(MockInterviewAnswer::getTotalScore).toList()));
        session.setConfidenceScore(avg(answers.stream().map(MockInterviewAnswer::getConfidenceScore).toList()));
        session.setCommunicationScore(avg(answers.stream().map(MockInterviewAnswer::getClarityScore).toList()));
        session.setTechnicalScore(avg(answers.stream().map(MockInterviewAnswer::getTechnicalScore).toList()));
        session.setTimeManagementScore(avg(answers.stream().map(MockInterviewAnswer::getTimeScore).toList()));
        session.setStrengths(buildStrengths(answers));
        session.setWeaknesses(buildWeaknesses(answers));
        session.setSuggestions(buildSuggestions(answers));
        session.setSummaryFeedback("Score formula: relevance 20%, technical accuracy 20%, communication 15%, confidence 10%, keyword coverage 15%, structure 10%, grammar 5%, time management 5%.");
        sessionRepository.save(session);
    }

    private MockInterviewAnswer evaluateLocally(MockInterviewSession session, SubmitMockAnswerRequest request) {
        String answerText = request.answerText().toLowerCase(Locale.ROOT);
        Set<String> keywords = keywordsFor(session.getRole(), session.getInterviewType());
        long matched = keywords.stream().filter(answerText::contains).count();
        int keywordScore = keywords.isEmpty() ? 60 : Math.round((matched * 100f) / keywords.size());
        int wordCount = answerText.isBlank() ? 0 : answerText.split("\\s+").length;
        int relevance = clamp(35 + keywordScore / 2 + (answerText.contains(session.getRole().toLowerCase(Locale.ROOT).split("\\s+")[0]) ? 15 : 0));
        int technical = session.getInterviewType() == MockInterviewType.HR || session.getInterviewType() == MockInterviewType.BEHAVIORAL
                ? clamp(55 + keywordScore / 3)
                : clamp(30 + keywordScore / 2 + (answerText.contains("example") || answerText.contains("project") ? 10 : 0));
        int clarity = clamp(wordCount < 20 ? 35 : wordCount > 180 ? 72 : 65 + Math.min(20, wordCount / 8));
        int confidence = clamp(70 - countFillers(answerText) * 8 + (answerText.contains("i led") || answerText.contains("i built") ? 10 : 0));
        int structure = clamp((answerText.contains("first") || answerText.contains("problem") ? 30 : 0)
                + (answerText.contains("because") || answerText.contains("therefore") ? 25 : 0)
                + (answerText.contains("result") || answerText.contains("impact") ? 35 : 20));
        int grammar = clamp(80 - Math.max(0, countFillers(answerText) - 1) * 5);
        int time = clamp(request.answerSeconds() <= 0 ? 60 : request.answerSeconds() < 20 ? 45 : request.answerSeconds() <= 150 ? 88 : 65);
        int total = Math.round(relevance * 0.20f + technical * 0.20f + clarity * 0.15f + confidence * 0.10f + keywordScore * 0.15f + structure * 0.10f + grammar * 0.05f + time * 0.05f);

        MockInterviewAnswer answer = new MockInterviewAnswer();
        answer.setQuestionIndex(request.questionIndex());
        answer.setQuestion(request.question());
        answer.setAnswerText(request.answerText());
        answer.setAnswerSeconds(request.answerSeconds());
        answer.setExpectedKeywords(new ArrayList<>(keywords));
        answer.setRelevanceScore(relevance);
        answer.setTechnicalScore(technical);
        answer.setClarityScore(clarity);
        answer.setConfidenceScore(confidence);
        answer.setKeywordScore(keywordScore);
        answer.setStructureScore(structure);
        answer.setGrammarScore(grammar);
        answer.setTimeScore(time);
        answer.setTotalScore(total);
        answer.setFeedback(total >= 80 ? "Strong answer. Keep adding specific measurable outcomes." : "Good practice attempt. Add clearer structure, role-specific keywords, and one concrete project example.");
        return answer;
    }

    private List<String> generateQuestions(String role, String experience, MockInterviewType type) {
        AiQuestionResponse ai = callAiQuestions(role, experience, type);
        if (ai != null && ai.questions() != null && !ai.questions().isEmpty()) {
            return ai.questions();
        }
        List<String> questions = new ArrayList<>();
        if (type == MockInterviewType.HR || type == MockInterviewType.MIXED) {
            questions.add("Tell me about yourself and why you are interested in a " + role + " role.");
        }
        if (type == MockInterviewType.TECHNICAL || type == MockInterviewType.MIXED) {
            questions.add("Explain the most important technical concepts required for a " + role + " at " + experience + " level.");
            questions.add("Describe a project where you used core " + role + " skills to solve a real problem.");
        }
        if (type == MockInterviewType.BEHAVIORAL || type == MockInterviewType.MIXED) {
            questions.add("Describe a time you handled conflict, ambiguity, or a tight deadline.");
        }
        if (type == MockInterviewType.CODING || type == MockInterviewType.MIXED) {
            questions.add("Walk through how you would solve a coding problem involving data structures, edge cases, and complexity.");
        }
        while (questions.size() < 5) {
            questions.add("What makes you a strong fit for this " + role + " position?");
        }
        return questions.stream().limit(6).toList();
    }

    private Set<String> keywordsFor(String role, MockInterviewType type) {
        Set<String> values = new LinkedHashSet<>();
        for (String token : role.toLowerCase(Locale.ROOT).split("[^a-z0-9+#.]+")) {
            if (token.length() > 2) values.add(token);
        }
        values.addAll(List.of("project", "impact", "problem", "solution", "team", "result"));
        if (type == MockInterviewType.TECHNICAL || type == MockInterviewType.CODING || type == MockInterviewType.MIXED) {
            values.addAll(List.of("architecture", "database", "api", "testing", "performance", "complexity", "security"));
        }
        if (type == MockInterviewType.HR || type == MockInterviewType.BEHAVIORAL || type == MockInterviewType.MIXED) {
            values.addAll(List.of("communication", "ownership", "learning", "collaboration", "feedback"));
        }
        return values;
    }

    private MockInterviewAnswer callAiEvaluate(MockInterviewSession session, SubmitMockAnswerRequest request) {
        try {
            String body = objectMapper.writeValueAsString(Map.of(
                    "role", session.getRole(),
                    "experienceLevel", session.getExperienceLevel(),
                    "interviewType", session.getInterviewType().name(),
                    "question", request.question(),
                    "answerText", request.answerText(),
                    "answerSeconds", request.answerSeconds()
            ));
            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(aiServiceUrl + "/mock-interview/evaluate"))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            HttpResponse<String> response = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                AiEvaluation evaluation = objectMapper.readValue(response.body(), AiEvaluation.class);
                MockInterviewAnswer answer = new MockInterviewAnswer();
                answer.setQuestionIndex(request.questionIndex());
                answer.setQuestion(request.question());
                answer.setAnswerText(request.answerText());
                answer.setAnswerSeconds(request.answerSeconds());
                answer.setExpectedKeywords(evaluation.expectedKeywords());
                answer.setRelevanceScore(evaluation.relevanceScore());
                answer.setTechnicalScore(evaluation.technicalScore());
                answer.setClarityScore(evaluation.clarityScore());
                answer.setConfidenceScore(evaluation.confidenceScore());
                answer.setKeywordScore(evaluation.keywordScore());
                answer.setStructureScore(evaluation.structureScore());
                answer.setGrammarScore(evaluation.grammarScore());
                answer.setTimeScore(evaluation.timeScore());
                answer.setTotalScore(evaluation.totalScore());
                answer.setFeedback(evaluation.feedback());
                return answer;
            }
        } catch (Exception ignored) {
            if (ignored instanceof InterruptedException) Thread.currentThread().interrupt();
        }
        return null;
    }

    private AiQuestionResponse callAiQuestions(String role, String experience, MockInterviewType type) {
        try {
            String body = objectMapper.writeValueAsString(Map.of("role", role, "experienceLevel", experience, "interviewType", type.name()));
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(aiServiceUrl + "/mock-interview/questions"))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            return response.statusCode() >= 200 && response.statusCode() < 300
                    ? objectMapper.readValue(response.body(), AiQuestionResponse.class)
                    : null;
        } catch (Exception ignored) {
            if (ignored instanceof InterruptedException) Thread.currentThread().interrupt();
            return null;
        }
    }

    private MockInterviewSessionResponse response(MockInterviewSession session, List<String> questions, List<MockInterviewAnswer> answers) {
        return new MockInterviewSessionResponse(session.getId(), session.getCandidateEmail(), session.getRole(), session.getExperienceLevel(),
                session.getInterviewType(), session.getStatus(), questions, answers, session.getOverallScore(), session.getConfidenceScore(),
                session.getCommunicationScore(), session.getTechnicalScore(), session.getTimeManagementScore(), session.getSummaryFeedback(),
                session.getStrengths(), session.getWeaknesses(), session.getSuggestions(), session.getStartedAt(), session.getCompletedAt());
    }

    private List<String> buildStrengths(List<MockInterviewAnswer> answers) {
        List<String> strengths = new ArrayList<>();
        if (avg(answers.stream().map(MockInterviewAnswer::getClarityScore).toList()) >= 75) strengths.add("Clear communication and readable answer flow.");
        if (avg(answers.stream().map(MockInterviewAnswer::getTechnicalScore).toList()) >= 75) strengths.add("Good technical accuracy for the selected role.");
        if (avg(answers.stream().map(MockInterviewAnswer::getConfidenceScore).toList()) >= 75) strengths.add("Confident language with limited hesitation.");
        return strengths.isEmpty() ? List.of("Completed realistic interview practice.") : strengths;
    }

    private List<String> buildWeaknesses(List<MockInterviewAnswer> answers) {
        List<String> weaknesses = new ArrayList<>();
        if (avg(answers.stream().map(MockInterviewAnswer::getKeywordScore).toList()) < 65) weaknesses.add("Needs stronger role-specific keyword coverage.");
        if (avg(answers.stream().map(MockInterviewAnswer::getStructureScore).toList()) < 65) weaknesses.add("Answers need clearer structure: situation, action, result.");
        if (avg(answers.stream().map(MockInterviewAnswer::getTimeScore).toList()) < 65) weaknesses.add("Answer timing should be more balanced.");
        return weaknesses;
    }

    private List<String> buildSuggestions(List<MockInterviewAnswer> answers) {
        return List.of("Use STAR for behavioral answers.", "Add one measurable project outcome per answer.", "Mention tools, tradeoffs, testing, and impact for technical answers.");
    }

    private int countFillers(String text) {
        int count = 0;
        for (String filler : List.of("um", "uh", "maybe", "basically", "actually", "like")) {
            count += Math.max(0, text.split("\\b" + filler + "\\b", -1).length - 1);
        }
        return count;
    }

    private int avg(List<Integer> scores) {
        return Math.round((float) scores.stream().mapToInt(Integer::intValue).average().orElse(0));
    }

    private int clamp(int value) {
        return Math.max(0, Math.min(100, value));
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record AiQuestionResponse(List<String> questions) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record AiEvaluation(int relevanceScore, int technicalScore, int clarityScore, int confidenceScore,
                                int keywordScore, int structureScore, int grammarScore, int timeScore,
                                int totalScore, String feedback, List<String> expectedKeywords) {}
}
