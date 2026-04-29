package com.jobportal.repository;

import com.jobportal.model.ProctoringEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProctoringEventRepository extends JpaRepository<ProctoringEvent, Long> {
    List<ProctoringEvent> findByAttemptIdOrderByCreatedAtAsc(Long attemptId);
}
