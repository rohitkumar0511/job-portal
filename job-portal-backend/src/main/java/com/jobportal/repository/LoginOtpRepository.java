package com.jobportal.repository;

import com.jobportal.model.LoginOtp;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface LoginOtpRepository extends JpaRepository<LoginOtp, Long> {
    Optional<LoginOtp> findTopByEmailIgnoreCaseAndUsedAtIsNullOrderByIdDesc(String email);
}
