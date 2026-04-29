package com.jobportal.repository;

import com.jobportal.model.JobApplication;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface JobApplicationRepository extends JpaRepository<JobApplication, Long> {
    List<JobApplication> findByJobIdOrderByAppliedAtDesc(Long jobId);
    List<JobApplication> findByEmailIgnoreCaseOrderByAppliedAtDesc(String email);
    List<JobApplication> findByJobIdInOrderByAppliedAtDesc(List<Long> jobIds);
}
