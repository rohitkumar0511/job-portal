package com.jobportal.model;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record StartMockInterviewRequest(
        @Email @NotBlank String candidateEmail,
        @NotBlank String role,
        @NotBlank String experienceLevel,
        @NotNull MockInterviewType interviewType
) {
}
