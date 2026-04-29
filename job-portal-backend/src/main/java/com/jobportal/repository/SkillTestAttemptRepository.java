package com.jobportal.repository;

import com.jobportal.model.SkillTestAttempt;
import com.jobportal.model.SkillTestStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SkillTestAttemptRepository extends JpaRepository<SkillTestAttempt, Long> {
    int countByJobIdAndCandidateEmailIgnoreCase(Long jobId, String candidateEmail);
    Optional<SkillTestAttempt> findTopByJobIdAndCandidateEmailIgnoreCaseOrderByStartedAtDesc(Long jobId, String candidateEmail);
    Optional<SkillTestAttempt> findTopByJobIdAndCandidateEmailIgnoreCaseAndStatusOrderBySubmittedAtDesc(Long jobId, String candidateEmail, SkillTestStatus status);
    List<SkillTestAttempt> findByJobIdInOrderByStartedAtDesc(List<Long> jobIds);
}
