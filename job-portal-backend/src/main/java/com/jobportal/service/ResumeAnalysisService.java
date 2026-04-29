package com.jobportal.service;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobportal.model.Job;
import com.jobportal.model.JobMatchScore;
import com.jobportal.model.ResumeAnalysis;
import com.jobportal.model.ResumeAnalysisResponse;
import com.jobportal.model.ResumeJobMatchResponse;
import com.jobportal.repository.JobMatchScoreRepository;
import com.jobportal.repository.JobRepository;
import com.jobportal.repository.ResumeAnalysisRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class ResumeAnalysisService {
    private static final Set<String> SKILL_DICTIONARY = Set.of(
            "react", "javascript", "typescript", "tailwind", "java", "spring boot", "rest", "sql",
            "mysql", "postgresql", "python", "fastapi", "flask", "docker", "git", "figma",
            "power bi", "excel", "communication", "screening", "ats", "research", "prototyping"
    );

    private final ResumeAnalysisRepository analysisRepository;
    private final JobMatchScoreRepository matchScoreRepository;
    private final JobRepository jobRepository;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String aiServiceUrl;

    public ResumeAnalysisService(ResumeAnalysisRepository analysisRepository,
                                 JobMatchScoreRepository matchScoreRepository,
                                 JobRepository jobRepository,
                                 ObjectMapper objectMapper,
                                 @Value("${ai.resume.service.url:http://localhost:8001}") String aiServiceUrl) {
        this.analysisRepository = analysisRepository;
        this.matchScoreRepository = matchScoreRepository;
        this.jobRepository = jobRepository;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newHttpClient();
        this.aiServiceUrl = aiServiceUrl;
    }

    public ResumeAnalysisResponse analyze(MultipartFile file, String candidateEmail, Long targetJobId) {
        validateFile(file);
        List<Job> jobs = jobRepository.findAll().stream().filter(Job::isActive).toList();
        AiResumeResponse aiResponse = callAiService(file, jobs, targetJobId);
        if (aiResponse == null) {
            aiResponse = analyzeLocally(file, jobs, targetJobId);
        }

        ResumeAnalysis analysis = new ResumeAnalysis();
        analysis.setCandidateEmail(candidateEmail);
        analysis.setFileName(file.getOriginalFilename());
        analysis.setTargetJobId(targetJobId);
        analysis.setAtsScore(aiResponse.atsScore());
        analysis.setExtractedSkills(aiResponse.extractedSkills());
        analysis.setMissingSkills(aiResponse.missingSkills());
        analysis.setSuggestions(aiResponse.suggestions());
        analysis.setAnalyzedAt(LocalDateTime.now());
        ResumeAnalysis saved = analysisRepository.save(analysis);

        List<ResumeJobMatchResponse> savedMatches = aiResponse.recommendedJobs().stream()
                .map(match -> saveMatch(saved.getId(), match))
                .toList();

        return new ResumeAnalysisResponse(
                saved.getId(),
                saved.getCandidateEmail(),
                saved.getFileName(),
                saved.getAtsScore(),
                saved.getExtractedSkills(),
                saved.getMissingSkills(),
                saved.getSuggestions(),
                savedMatches,
                saved.getAnalyzedAt()
        );
    }

    public List<ResumeAnalysis> history(String candidateEmail) {
        return analysisRepository.findByCandidateEmailIgnoreCaseOrderByAnalyzedAtDesc(candidateEmail);
    }

    public List<ResumeJobMatchResponse> matches(Long analysisId) {
        Map<Long, Job> jobs = jobRepository.findAll().stream().collect(java.util.stream.Collectors.toMap(Job::getId, job -> job));
        return matchScoreRepository.findByAnalysisIdOrderByMatchScoreDesc(analysisId).stream()
                .map(match -> {
                    Job job = jobs.get(match.getJobId());
                    return new ResumeJobMatchResponse(
                            match.getJobId(),
                            job == null ? "Job #" + match.getJobId() : job.getTitle(),
                            job == null ? "Company unavailable" : job.getCompany(),
                            job == null ? "-" : job.getLocation(),
                            match.getMatchScore(),
                            match.getMatchingSkills(),
                            match.getMissingSkills()
                    );
                })
                .toList();
    }

    private ResumeJobMatchResponse saveMatch(Long analysisId, ResumeJobMatchResponse response) {
        JobMatchScore score = new JobMatchScore();
        score.setAnalysisId(analysisId);
        score.setJobId(response.jobId());
        score.setMatchScore(response.matchScore());
        score.setMatchingSkills(response.matchingSkills());
        score.setMissingSkills(response.missingSkills());
        matchScoreRepository.save(score);
        return response;
    }

    private AiResumeResponse callAiService(MultipartFile file, List<Job> jobs, Long targetJobId) {
        try {
            String boundary = "----JobPortalResumeBoundary" + System.currentTimeMillis();
            byte[] body = buildMultipartBody(file, jobs, targetJobId, boundary);
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(aiServiceUrl + "/analyze"))
                    .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                    .POST(HttpRequest.BodyPublishers.ofByteArray(body))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                return objectMapper.readValue(response.body(), AiResumeResponse.class);
            }
        } catch (IOException | InterruptedException | RuntimeException ignored) {
            if (ignored instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
        }
        return null;
    }

    private byte[] buildMultipartBody(MultipartFile file, List<Job> jobs, Long targetJobId, String boundary) throws IOException {
        String jobsJson = objectMapper.writeValueAsString(jobs.stream().map(JobPayload::from).toList());
        StringBuilder builder = new StringBuilder();
        appendField(builder, boundary, "targetJobId", targetJobId == null ? "" : String.valueOf(targetJobId));
        appendField(builder, boundary, "jobs", jobsJson);
        builder.append("--").append(boundary).append("\r\n")
                .append("Content-Disposition: form-data; name=\"file\"; filename=\"")
                .append(file.getOriginalFilename() == null ? "resume" : file.getOriginalFilename())
                .append("\"\r\n")
                .append("Content-Type: ")
                .append(file.getContentType() == null ? "application/octet-stream" : file.getContentType())
                .append("\r\n\r\n");

        byte[] prefix = builder.toString().getBytes(StandardCharsets.UTF_8);
        byte[] content = file.getBytes();
        byte[] suffix = ("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8);
        byte[] body = new byte[prefix.length + content.length + suffix.length];
        System.arraycopy(prefix, 0, body, 0, prefix.length);
        System.arraycopy(content, 0, body, prefix.length, content.length);
        System.arraycopy(suffix, 0, body, prefix.length + content.length, suffix.length);
        return body;
    }

    private void appendField(StringBuilder builder, String boundary, String name, String value) {
        builder.append("--").append(boundary).append("\r\n")
                .append("Content-Disposition: form-data; name=\"").append(name).append("\"\r\n\r\n")
                .append(value).append("\r\n");
    }

    private AiResumeResponse analyzeLocally(MultipartFile file, List<Job> jobs, Long targetJobId) {
        String text = extractPlainText(file).toLowerCase(Locale.ROOT);
        List<String> extractedSkills = SKILL_DICTIONARY.stream()
                .filter(text::contains)
                .sorted()
                .toList();

        List<ResumeJobMatchResponse> matches = jobs.stream()
                .map(job -> scoreJob(job, extractedSkills, text))
                .sorted(Comparator.comparing(ResumeJobMatchResponse::matchScore).reversed())
                .limit(10)
                .toList();

        ResumeJobMatchResponse target = targetJobId == null ? matches.stream().findFirst().orElse(null) : matches.stream()
                .filter(match -> match.jobId().equals(targetJobId))
                .findFirst()
                .orElse(null);
        int atsScore = target == null ? 0 : target.matchScore();
        List<String> missingSkills = target == null ? List.of() : target.missingSkills();
        List<String> suggestions = buildSuggestions(missingSkills, extractedSkills);
        return new AiResumeResponse(atsScore, extractedSkills, missingSkills, suggestions, matches);
    }

    private ResumeJobMatchResponse scoreJob(Job job, List<String> extractedSkills, String resumeText) {
        List<String> requiredSkills = job.getSkills() == null ? List.of() : job.getSkills();
        Set<String> normalizedResumeSkills = extractedSkills.stream().map(this::normalize).collect(java.util.stream.Collectors.toSet());
        List<String> matchingSkills = requiredSkills.stream()
                .filter(skill -> normalizedResumeSkills.contains(normalize(skill)) || resumeText.contains(normalize(skill)))
                .toList();
        List<String> missingSkills = requiredSkills.stream()
                .filter(skill -> !matchingSkills.contains(skill))
                .toList();

        int skillScore = requiredSkills.isEmpty() ? 50 : Math.round((matchingSkills.size() * 70f) / requiredSkills.size());
        int keywordScore = keywordOverlap(resumeText, job) * 20 / 100;
        int experienceScore = resumeText.contains("year") || resumeText.contains("experience") ? 10 : 4;
        int score = Math.min(100, skillScore + keywordScore + experienceScore);
        return new ResumeJobMatchResponse(job.getId(), job.getTitle(), job.getCompany(), job.getLocation(), score, matchingSkills, missingSkills);
    }

    private int keywordOverlap(String resumeText, Job job) {
        Set<String> jobTokens = tokenize(job.getTitle() + " " + job.getDescription() + " " + String.join(" ", job.getSkills()));
        if (jobTokens.isEmpty()) {
            return 0;
        }
        long hits = jobTokens.stream().filter(resumeText::contains).count();
        return Math.round((hits * 100f) / jobTokens.size());
    }

    private Set<String> tokenize(String value) {
        Set<String> stopwords = Set.of("and", "or", "the", "with", "for", "to", "a", "an", "of", "in", "on", "using");
        Set<String> tokens = new LinkedHashSet<>();
        for (String token : value.toLowerCase(Locale.ROOT).split("[^a-z0-9+#.]+")) {
            if (token.length() > 2 && !stopwords.contains(token)) {
                tokens.add(token);
            }
        }
        return tokens;
    }

    private String extractPlainText(MultipartFile file) {
        try {
            return new String(file.getBytes(), StandardCharsets.UTF_8);
        } catch (IOException exception) {
            return "";
        }
    }

    private List<String> buildSuggestions(List<String> missingSkills, List<String> extractedSkills) {
        List<String> suggestions = new ArrayList<>();
        if (!missingSkills.isEmpty()) {
            suggestions.add("Add project bullets that demonstrate " + String.join(", ", missingSkills) + ".");
            suggestions.add("Include measurable impact for the missing skills in your experience section.");
        }
        if (extractedSkills.size() < 5) {
            suggestions.add("Add a dedicated skills section with tools, frameworks, databases, and domain keywords.");
        }
        suggestions.add("Use job-title keywords naturally in summary and project descriptions.");
        return suggestions;
    }

    private String normalize(String value) {
        return value == null ? "" : value.toLowerCase(Locale.ROOT).trim();
    }

    private void validateFile(MultipartFile file) {
        if (file.isEmpty()) {
            throw new IllegalArgumentException("Resume file is required");
        }
        String fileName = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase(Locale.ROOT);
        if (!(fileName.endsWith(".pdf") || fileName.endsWith(".docx") || fileName.endsWith(".txt"))) {
            throw new IllegalArgumentException("Only PDF, DOCX, or TXT resumes are supported");
        }
        if (file.getSize() > 5 * 1024 * 1024) {
            throw new IllegalArgumentException("Resume file must be under 5 MB");
        }
    }

    private record JobPayload(Long id, String title, String company, String location, String experience, String description, List<String> skills) {
        private static JobPayload from(Job job) {
            return new JobPayload(job.getId(), job.getTitle(), job.getCompany(), job.getLocation(), job.getExperience(), job.getDescription(), job.getSkills());
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record AiResumeResponse(
            int atsScore,
            List<String> extractedSkills,
            List<String> missingSkills,
            List<String> suggestions,
            List<ResumeJobMatchResponse> recommendedJobs
    ) {
        private AiResumeResponse {
            extractedSkills = extractedSkills == null ? List.of() : extractedSkills;
            missingSkills = missingSkills == null ? List.of() : missingSkills;
            suggestions = suggestions == null ? List.of() : suggestions;
            recommendedJobs = recommendedJobs == null ? List.of() : recommendedJobs;
        }
    }
}
