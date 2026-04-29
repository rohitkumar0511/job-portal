package com.jobportal.repository;

import com.jobportal.model.ResumeAnalysis;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ResumeAnalysisRepository extends JpaRepository<ResumeAnalysis, Long> {
    List<ResumeAnalysis> findByCandidateEmailIgnoreCaseOrderByAnalyzedAtDesc(String candidateEmail);
}
