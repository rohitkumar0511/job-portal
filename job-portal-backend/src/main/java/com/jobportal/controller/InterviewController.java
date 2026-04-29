package com.jobportal.controller;

import com.jobportal.model.BookInterviewSlotRequest;
import com.jobportal.model.CreateInterviewSlotRequest;
import com.jobportal.model.InterviewSlot;
import com.jobportal.model.UpdateInterviewRequest;
import com.jobportal.service.InterviewService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/interviews")
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
public class InterviewController {
    private final InterviewService interviewService;

    public InterviewController(InterviewService interviewService) {
        this.interviewService = interviewService;
    }

    @PostMapping("/slots")
    public ResponseEntity<?> createSlot(@Valid @RequestBody CreateInterviewSlotRequest request) {
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(interviewService.createSlot(request));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @PostMapping("/slots/{slotId}/book")
    public ResponseEntity<?> book(@PathVariable Long slotId, @Valid @RequestBody BookInterviewSlotRequest request) {
        try {
            return ResponseEntity.ok(interviewService.bookSlot(slotId, request));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @PutMapping("/{slotId}")
    public ResponseEntity<?> update(@PathVariable Long slotId, @RequestBody UpdateInterviewRequest request) {
        try {
            return ResponseEntity.ok(interviewService.update(slotId, request));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @PostMapping("/{slotId}/cancel")
    public ResponseEntity<?> cancel(@PathVariable Long slotId) {
        try {
            return ResponseEntity.ok(interviewService.cancel(slotId));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @GetMapping("/recruiter")
    public List<InterviewSlot> recruiterInterviews(@RequestParam String recruiterEmail) {
        return interviewService.recruiterInterviews(recruiterEmail);
    }

    @GetMapping("/candidate")
    public List<InterviewSlot> candidateInterviews(@RequestParam String candidateEmail) {
        return interviewService.candidateInterviews(candidateEmail);
    }

    @GetMapping("/available")
    public ResponseEntity<?> availableSlots(@RequestParam Long applicationId, @RequestParam String candidateEmail) {
        try {
            return ResponseEntity.ok(interviewService.availableSlots(applicationId, candidateEmail));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }
}
