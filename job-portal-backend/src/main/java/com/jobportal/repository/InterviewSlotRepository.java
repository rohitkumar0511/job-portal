package com.jobportal.repository;

import com.jobportal.model.InterviewSlot;
import com.jobportal.model.InterviewStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

public interface InterviewSlotRepository extends JpaRepository<InterviewSlot, Long> {
    List<InterviewSlot> findByRecruiterEmailIgnoreCaseOrderByStartTimeAsc(String recruiterEmail);

    List<InterviewSlot> findByCandidateEmailIgnoreCaseOrderByStartTimeAsc(String candidateEmail);

    List<InterviewSlot> findByJobIdAndStatusOrderByStartTimeAsc(Long jobId, InterviewStatus status);

    List<InterviewSlot> findByApplicationIdOrderByStartTimeAsc(Long applicationId);

    boolean existsByRecruiterEmailIgnoreCaseAndStatusInAndStartTimeLessThanAndEndTimeGreaterThan(
            String recruiterEmail,
            Collection<InterviewStatus> statuses,
            LocalDateTime endTime,
            LocalDateTime startTime
    );

    boolean existsByApplicationIdAndStatusIn(Long applicationId, Collection<InterviewStatus> statuses);
}
