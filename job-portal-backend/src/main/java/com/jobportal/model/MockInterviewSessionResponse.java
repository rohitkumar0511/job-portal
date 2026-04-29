package com.jobportal.model;

import java.time.LocalDateTime;
import java.util.List;

public record MockInterviewSessionResponse(
        Long id,
        String candidateEmail,
        String role,
        String experienceLevel,
        MockInterviewType interviewType,
        MockInterviewStatus status,
        List<String> questions,
        List<MockInterviewAnswer> answers,
        int overallScore,
        int confidenceScore,
        int communicationScore,
        int technicalScore,
        int timeManagementScore,
        String summaryFeedback,
        List<String> strengths,
        List<String> weaknesses,
        List<String> suggestions,
        LocalDateTime startedAt,
        LocalDateTime completedAt
) {
}
