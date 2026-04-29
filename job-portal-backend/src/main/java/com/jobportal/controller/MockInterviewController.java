package com.jobportal.controller;

import com.jobportal.model.StartMockInterviewRequest;
import com.jobportal.model.SubmitMockAnswerRequest;
import com.jobportal.service.MockInterviewService;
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

@RestController
@RequestMapping("/api/mock-interviews")
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
public class MockInterviewController {
    private final MockInterviewService mockInterviewService;

    public MockInterviewController(MockInterviewService mockInterviewService) {
        this.mockInterviewService = mockInterviewService;
    }

    @PostMapping("/start")
    public ResponseEntity<?> start(@Valid @RequestBody StartMockInterviewRequest request) {
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(mockInterviewService.start(request));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @PostMapping("/{sessionId}/answers")
    public ResponseEntity<?> submitAnswer(@PathVariable Long sessionId, @Valid @RequestBody SubmitMockAnswerRequest request) {
        try {
            return ResponseEntity.ok(mockInterviewService.submitAnswer(sessionId, request));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @PostMapping("/{sessionId}/complete")
    public ResponseEntity<?> complete(@PathVariable Long sessionId) {
        try {
            return ResponseEntity.ok(mockInterviewService.complete(sessionId));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @GetMapping("/{sessionId}")
    public ResponseEntity<?> byId(@PathVariable Long sessionId) {
        try {
            return ResponseEntity.ok(mockInterviewService.byId(sessionId));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @GetMapping("/history")
    public ResponseEntity<?> history(@RequestParam String candidateEmail) {
        return ResponseEntity.ok(mockInterviewService.history(candidateEmail));
    }
}
