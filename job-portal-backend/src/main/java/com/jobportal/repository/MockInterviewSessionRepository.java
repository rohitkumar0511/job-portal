package com.jobportal.repository;

import com.jobportal.model.MockInterviewSession;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MockInterviewSessionRepository extends JpaRepository<MockInterviewSession, Long> {
    List<MockInterviewSession> findByCandidateEmailIgnoreCaseOrderByStartedAtDesc(String candidateEmail);
}
