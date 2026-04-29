package com.jobportal.model;

import java.time.LocalDateTime;
import java.util.List;

public record StartSkillTestResponse(
        Long attemptId,
        Long jobId,
        String candidateEmail,
        int attemptNumber,
        int timeLimitMinutes,
        int passPercentage,
        LocalDateTime expiresAt,
        List<TestQuestion> questions
) {
}
