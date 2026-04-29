package com.jobportal.repository;

import com.jobportal.model.MockInterviewAnswer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MockInterviewAnswerRepository extends JpaRepository<MockInterviewAnswer, Long> {
    List<MockInterviewAnswer> findBySessionIdOrderByQuestionIndexAsc(Long sessionId);
}
