package com.jobportal.model;

public record SkillTestEligibilityResponse(
        boolean eligible,
        SkillTestStatus status,
        int score,
        int attemptCount,
        int maxAttempts,
        String message,
        Long latestAttemptId
) {
}
