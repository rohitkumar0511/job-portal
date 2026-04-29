package com.jobportal.repository;

import com.jobportal.model.Job;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface JobRepository extends JpaRepository<Job, Long> {
    long countByLocationIgnoreCaseOrTypeIgnoreCase(String location, String type);
    List<Job> findByRecruiterEmailIgnoreCase(String recruiterEmail);
}
