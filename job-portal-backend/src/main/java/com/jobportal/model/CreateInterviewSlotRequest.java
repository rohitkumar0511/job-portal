package com.jobportal.model;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;

public record CreateInterviewSlotRequest(
        @NotNull Long jobId,
        @Email String recruiterEmail,
        @NotNull LocalDateTime startTime,
        @NotNull LocalDateTime endTime,
        String meetingLink,
        String calendarProvider
) {
}
