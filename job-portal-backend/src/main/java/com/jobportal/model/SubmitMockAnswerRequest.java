package com.jobportal.model;

import jakarta.validation.constraints.NotBlank;

public record SubmitMockAnswerRequest(
        int questionIndex,
        @NotBlank String question,
        @NotBlank String answerText,
        int answerSeconds
) {
}
