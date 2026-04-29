package com.jobportal.repository;

import com.jobportal.model.ResumeAuthenticityCheck;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ResumeAuthenticityCheckRepository extends JpaRepository<ResumeAuthenticityCheck, Long> {
    Optional<ResumeAuthenticityCheck> findTopByCandidateEmailIgnoreCaseOrderByCheckedAtDesc(String candidateEmail);

    List<ResumeAuthenticityCheck> findBySuspiciousTrueOrderByCheckedAtDesc();
}
