package com.jobportal.model;

import java.util.List;

public record TrustProfileResponse(
        Long userId,
        String name,
        String email,
        UserRole role,
        boolean emailVerified,
        boolean phoneVerified,
        boolean verifiedBadge,
        int profileCompleteness,
        int resumeAuthenticityScore,
        boolean suspicious,
        List<String> suggestions,
        List<String> flags
) {
}
