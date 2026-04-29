package com.jobportal.model;

public record LoginResponse(Long id, String name, String email, UserRole role) {
}
