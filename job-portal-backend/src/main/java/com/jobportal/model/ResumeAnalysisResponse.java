package com.jobportal.model;

import java.time.LocalDateTime;
import java.util.List;

public record ResumeAnalysisResponse(
        Long analysisId,
        String candidateEmail,
        String fileName,
        int atsScore,
        List<String> extractedSkills,
        List<String> missingSkills,
        List<String> suggestions,
        List<ResumeJobMatchResponse> recommendedJobs,
        LocalDateTime analyzedAt
) {
}
