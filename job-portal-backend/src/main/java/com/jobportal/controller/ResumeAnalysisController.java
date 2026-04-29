package com.jobportal.controller;

import com.jobportal.model.ResumeAnalysis;
import com.jobportal.model.ResumeAnalysisResponse;
import com.jobportal.model.ResumeJobMatchResponse;
import com.jobportal.service.ResumeAnalysisService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/resumes")
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
public class ResumeAnalysisController {
    private final ResumeAnalysisService resumeAnalysisService;

    public ResumeAnalysisController(ResumeAnalysisService resumeAnalysisService) {
        this.resumeAnalysisService = resumeAnalysisService;
    }

    @PostMapping(value = "/analyze", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> analyze(@RequestPart("file") MultipartFile file,
                                     @RequestParam String candidateEmail,
                                     @RequestParam(required = false) Long targetJobId) {
        try {
            ResumeAnalysisResponse response = resumeAnalysisService.analyze(file, candidateEmail, targetJobId);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @GetMapping("/history")
    public List<ResumeAnalysis> history(@RequestParam String candidateEmail) {
        return resumeAnalysisService.history(candidateEmail);
    }

    @GetMapping("/{analysisId}/matches")
    public List<ResumeJobMatchResponse> matches(@PathVariable Long analysisId) {
        return resumeAnalysisService.matches(analysisId);
    }
}
