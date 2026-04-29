package com.jobportal.model;

import java.util.List;

public record SkillTestReport(SkillTestAttempt attempt, List<ProctoringEvent> logs) {
}
