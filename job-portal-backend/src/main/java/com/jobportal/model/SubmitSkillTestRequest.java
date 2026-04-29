package com.jobportal.model;

import jakarta.validation.Valid;

import java.util.List;

public record SubmitSkillTestRequest(@Valid List<TestAnswerRequest> answers, List<ProctoringLogRequest> logs) {
}
