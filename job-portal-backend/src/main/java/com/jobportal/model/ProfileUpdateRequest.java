package com.jobportal.model;

import java.util.List;

public record ProfileUpdateRequest(
        String phone,
        List<String> skills,
        String education,
        String experience,
        String profilePhotoUrl
) {
}
