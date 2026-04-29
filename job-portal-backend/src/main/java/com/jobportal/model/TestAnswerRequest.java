package com.jobportal.model;

import jakarta.validation.constraints.NotBlank;

public record TestAnswerRequest(@NotBlank String questionId, @NotBlank String answer) {
}
