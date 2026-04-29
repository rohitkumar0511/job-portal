package com.jobportal.service;

import com.jobportal.model.AppUser;
import com.jobportal.model.LoginRequest;
import com.jobportal.model.LoginResponse;
import com.jobportal.repository.AppUserRepository;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
    private final AppUserRepository appUserRepository;

    public AuthService(AppUserRepository appUserRepository) {
        this.appUserRepository = appUserRepository;
    }

    public LoginResponse login(LoginRequest request) {
        AppUser user = appUserRepository.findByEmailIgnoreCase(request.email())
                .filter(appUser -> appUser.getPassword().equals(request.password()))
                .orElseThrow(() -> new IllegalArgumentException("Invalid email or password"));

        return new LoginResponse(user.getId(), user.getName(), user.getEmail(), user.getRole());
    }
}
