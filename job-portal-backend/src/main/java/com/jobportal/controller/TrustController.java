package com.jobportal.controller;

import com.jobportal.model.ProfileUpdateRequest;
import com.jobportal.service.TrustService;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/trust")
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
public class TrustController {
    private final TrustService trustService;

    public TrustController(TrustService trustService) {
        this.trustService = trustService;
    }

    @PostMapping("/email/send")
    public ResponseEntity<?> sendVerification(@RequestParam @Email String email) {
        try {
            return ResponseEntity.ok(trustService.sendVerification(email));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @PostMapping("/email/verify")
    public ResponseEntity<?> verifyEmail(@RequestParam @NotBlank String token) {
        try {
            return ResponseEntity.ok(trustService.verifyEmail(token));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @GetMapping("/profile")
    public ResponseEntity<?> profile(@RequestParam @Email String email) {
        try {
            return ResponseEntity.ok(trustService.profile(email));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(@RequestParam @Email String email, @RequestBody ProfileUpdateRequest request) {
        try {
            return ResponseEntity.ok(trustService.updateProfile(email, request));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @PostMapping("/resume-authenticity")
    public ResponseEntity<?> resumeAuthenticity(@RequestParam @Email String email, @RequestParam MultipartFile file) {
        try {
            return ResponseEntity.ok(trustService.analyzeResume(email, file));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @GetMapping("/suspicious")
    public ResponseEntity<?> suspiciousProfiles() {
        return ResponseEntity.ok(trustService.suspiciousProfiles());
    }
}
