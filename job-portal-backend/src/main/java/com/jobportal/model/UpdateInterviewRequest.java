package com.jobportal.model;

import java.time.LocalDateTime;

public record UpdateInterviewRequest(
        LocalDateTime startTime,
        LocalDateTime endTime,
        String meetingLink,
        String recruiterNotes,
        InterviewStatus status
) {
}
