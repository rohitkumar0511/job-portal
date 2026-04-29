package com.jobportal.repository;

import com.jobportal.model.JobMatchScore;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface JobMatchScoreRepository extends JpaRepository<JobMatchScore, Long> {
    List<JobMatchScore> findByAnalysisIdOrderByMatchScoreDesc(Long analysisId);
}
