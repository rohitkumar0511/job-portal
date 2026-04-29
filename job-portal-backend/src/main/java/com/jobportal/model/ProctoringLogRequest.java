package com.jobportal.model;

import jakarta.validation.constraints.NotNull;

public record ProctoringLogRequest(@NotNull ProctoringEventType eventType, String message) {
}
