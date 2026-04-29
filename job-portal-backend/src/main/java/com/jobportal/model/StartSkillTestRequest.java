package com.jobportal.model;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotNull;

public record StartSkillTestRequest(@NotNull Long jobId, @Email String candidateEmail) {
}
