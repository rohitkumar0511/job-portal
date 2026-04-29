package com.jobportal.repository;

import com.jobportal.model.ChatRoom;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ChatRoomRepository extends JpaRepository<ChatRoom, Long> {
    Optional<ChatRoom> findByApplicationId(Long applicationId);
    List<ChatRoom> findByRecruiterEmailIgnoreCaseOrJobSeekerEmailIgnoreCaseOrderByLastMessageAtDesc(String recruiterEmail, String jobSeekerEmail);
}
