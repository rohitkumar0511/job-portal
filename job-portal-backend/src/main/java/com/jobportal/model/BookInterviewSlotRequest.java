package com.jobportal.model;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotNull;

public record BookInterviewSlotRequest(
        @NotNull Long applicationId,
        @Email String candidateEmail
) {
}
