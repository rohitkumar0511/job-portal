package com.jobportal.controller;

import com.jobportal.model.ProctoringLogRequest;
import com.jobportal.model.SkillTestAttempt;
import com.jobportal.model.SkillTestEligibilityResponse;
import com.jobportal.model.SkillTestReport;
import com.jobportal.model.StartSkillTestRequest;
import com.jobportal.model.StartSkillTestResponse;
import com.jobportal.model.SubmitSkillTestRequest;
import com.jobportal.service.SkillTestService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/tests")
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
public class SkillTestController {
    private final SkillTestService skillTestService;

    public SkillTestController(SkillTestService skillTestService) {
        this.skillTestService = skillTestService;
    }

    @PostMapping("/start")
    public ResponseEntity<?> start(@Valid @RequestBody StartSkillTestRequest request) {
        try {
            StartSkillTestResponse response = skillTestService.start(request);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @PostMapping("/{attemptId}/logs")
    public ResponseEntity<Void> log(@PathVariable Long attemptId, @Valid @RequestBody ProctoringLogRequest request) {
        skillTestService.log(attemptId, request.eventType(), request.message());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{attemptId}/submit")
    public ResponseEntity<?> submit(@PathVariable Long attemptId, @Valid @RequestBody SubmitSkillTestRequest request) {
        try {
            SkillTestAttempt attempt = skillTestService.submit(attemptId, request);
            return ResponseEntity.ok(attempt);
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @GetMapping("/eligibility")
    public SkillTestEligibilityResponse eligibility(@RequestParam Long jobId, @RequestParam String candidateEmail) {
        return skillTestService.eligibility(jobId, candidateEmail);
    }

    @GetMapping("/{attemptId}/report")
    public ResponseEntity<?> report(@PathVariable Long attemptId) {
        try {
            return ResponseEntity.ok(skillTestService.report(attemptId));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/reports")
    public List<SkillTestReport> recruiterReports(@RequestParam String recruiterEmail) {
        return skillTestService.recruiterReports(recruiterEmail);
    }
}
