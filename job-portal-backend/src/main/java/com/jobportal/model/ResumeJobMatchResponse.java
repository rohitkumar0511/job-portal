package com.jobportal.model;

import java.util.List;

public record ResumeJobMatchResponse(
        Long jobId,
        String title,
        String company,
        String location,
        int matchScore,
        List<String> matchingSkills,
        List<String> missingSkills
) {
}
