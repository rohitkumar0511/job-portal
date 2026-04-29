package com.jobportal.service;

import com.jobportal.model.AppUser;
import com.jobportal.model.LoginOtp;
import com.jobportal.model.LoginResponse;
import com.jobportal.model.ProfileUpdateRequest;
import com.jobportal.model.ResumeAuthenticityCheck;
import com.jobportal.model.TrustProfileResponse;
import com.jobportal.model.VerificationToken;
import com.jobportal.repository.AppUserRepository;
import com.jobportal.repository.LoginOtpRepository;
import com.jobportal.repository.ResumeAuthenticityCheckRepository;
import com.jobportal.repository.VerificationTokenRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;

@Service
@Transactional
public class TrustService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final List<String> SUSPICIOUS_KEYWORDS = List.of("fake", "proxy", "dummy", "forged", "edited certificate");

    private final AppUserRepository userRepository;
    private final VerificationTokenRepository tokenRepository;
    private final LoginOtpRepository otpRepository;
    private final ResumeAuthenticityCheckRepository authenticityRepository;
    private final EmailService emailService;

    public TrustService(AppUserRepository userRepository,
                        VerificationTokenRepository tokenRepository,
                        LoginOtpRepository otpRepository,
                        ResumeAuthenticityCheckRepository authenticityRepository,
                        EmailService emailService) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.otpRepository = otpRepository;
        this.authenticityRepository = authenticityRepository;
        this.emailService = emailService;
    }

    public String sendVerification(String email) {
        AppUser user = findUser(email);
        if (user.isEmailVerified()) {
            return "Email is already verified.";
        }

        String token = secureToken();
        VerificationToken verificationToken = new VerificationToken();
        verificationToken.setEmail(user.getEmail());
        verificationToken.setTokenHash(hash(token));
        verificationToken.setExpiresAt(LocalDateTime.now().plusHours(24));
        tokenRepository.save(verificationToken);
        emailService.sendVerificationEmail(user.getEmail(), token);
        return "Verification email sent. Demo token: " + token;
    }

    public String verifyEmail(String token) {
        VerificationToken verificationToken = tokenRepository.findByTokenHash(hash(token))
                .orElseThrow(() -> new IllegalArgumentException("Invalid verification token"));
        if (verificationToken.getUsedAt() != null) {
            throw new IllegalArgumentException("Verification token has already been used");
        }
        if (verificationToken.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Verification token expired");
        }

        AppUser user = findUser(verificationToken.getEmail());
        user.setEmailVerified(true);
        userRepository.save(user);
        verificationToken.setUsedAt(LocalDateTime.now());
        tokenRepository.save(verificationToken);
        return "Email verified successfully.";
    }

    public String requestOtp(String email) {
        AppUser user = findUser(email);
        String otp = "%06d".formatted(RANDOM.nextInt(1_000_000));
        LoginOtp loginOtp = new LoginOtp();
        loginOtp.setEmail(user.getEmail());
        loginOtp.setOtpHash(hash(otp));
        loginOtp.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        otpRepository.save(loginOtp);
        emailService.sendOtpEmail(user.getEmail(), otp);
        return "OTP sent. Demo OTP: " + otp;
    }

    public LoginResponse verifyOtp(String email, String otp) {
        LoginOtp loginOtp = otpRepository.findTopByEmailIgnoreCaseAndUsedAtIsNullOrderByIdDesc(email)
                .orElseThrow(() -> new IllegalArgumentException("Request a new OTP first"));
        if (loginOtp.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("OTP expired");
        }
        if (loginOtp.getAttempts() >= loginOtp.getMaxAttempts()) {
            throw new IllegalArgumentException("Too many OTP attempts. Request a new OTP.");
        }

        loginOtp.setAttempts(loginOtp.getAttempts() + 1);
        if (!loginOtp.getOtpHash().equals(hash(otp))) {
            otpRepository.save(loginOtp);
            throw new IllegalArgumentException("Invalid OTP");
        }

        loginOtp.setUsedAt(LocalDateTime.now());
        otpRepository.save(loginOtp);
        AppUser user = findUser(email);
        return new LoginResponse(user.getId(), user.getName(), user.getEmail(), user.getRole());
    }

    public TrustProfileResponse updateProfile(String email, ProfileUpdateRequest request) {
        AppUser user = findUser(email);
        user.setPhone(request.phone());
        user.setSkills(request.skills() == null ? List.of() : request.skills());
        user.setEducation(request.education());
        user.setExperience(request.experience());
        user.setProfilePhotoUrl(request.profilePhotoUrl());
        userRepository.save(user);
        return profile(email);
    }

    public ResumeAuthenticityCheck analyzeResume(String email, MultipartFile file) {
        AppUser user = findUser(email);
        String text = extractText(file).toLowerCase(Locale.ROOT);
        List<String> flags = new ArrayList<>();
        List<String> suggestions = new ArrayList<>();
        int score = 100;

        if (!text.contains(user.getEmail().toLowerCase(Locale.ROOT))) {
            score -= 20;
            flags.add("Resume email does not match account email.");
            suggestions.add("Add the same verified email address to your resume.");
        }
        if (!containsAny(text, "@", "gmail.com", "outlook.com", "linkedin.com")) {
            score -= 15;
            flags.add("Missing clear contact details.");
            suggestions.add("Add email, phone, and LinkedIn/GitHub links.");
        }
        if (!containsAny(text, user.getName().toLowerCase(Locale.ROOT).split("\\s+"))) {
            score -= 15;
            flags.add("Candidate name could not be matched in resume text.");
        }
        if (SUSPICIOUS_KEYWORDS.stream().anyMatch(text::contains)) {
            score -= 30;
            flags.add("Suspicious resume keywords detected.");
        }
        if (user.getSkills() != null && !user.getSkills().isEmpty()) {
            long matchedSkills = user.getSkills().stream().filter(skill -> text.contains(skill.toLowerCase(Locale.ROOT))).count();
            if (matchedSkills == 0) {
                score -= 15;
                flags.add("Profile skills do not appear in the resume.");
                suggestions.add("Align profile skills with resume project and experience sections.");
            }
        }
        if (text.length() < 500) {
            score -= 10;
            flags.add("Resume content is very short.");
        }

        ResumeAuthenticityCheck check = new ResumeAuthenticityCheck();
        check.setCandidateEmail(user.getEmail());
        check.setFileName(file.getOriginalFilename());
        check.setAuthenticityScore(Math.max(0, Math.min(100, score)));
        check.setSuspicious(score < 65 || !flags.isEmpty() && score < 80);
        check.setFlags(flags);
        check.setSuggestions(suggestions.isEmpty() ? List.of("Keep your resume consistent with verified profile information.") : suggestions);
        ResumeAuthenticityCheck saved = authenticityRepository.save(check);

        user.setResumeUploaded(true);
        userRepository.save(user);
        return saved;
    }

    public TrustProfileResponse profile(String email) {
        AppUser user = findUser(email);
        ResumeAuthenticityCheck latest = authenticityRepository.findTopByCandidateEmailIgnoreCaseOrderByCheckedAtDesc(email).orElse(null);
        List<String> suggestions = new ArrayList<>();
        int complete = completeness(user, suggestions);
        int authenticity = latest == null ? 0 : latest.getAuthenticityScore();
        boolean suspicious = latest != null && latest.isSuspicious();
        List<String> flags = latest == null ? List.of() : latest.getFlags();

        return new TrustProfileResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.isEmailVerified(),
                user.isPhoneVerified(),
                user.isEmailVerified() && complete >= 75 && !suspicious,
                complete,
                authenticity,
                suspicious,
                suggestions,
                flags
        );
    }

    public List<TrustProfileResponse> suspiciousProfiles() {
        return authenticityRepository.findBySuspiciousTrueOrderByCheckedAtDesc().stream()
                .map(check -> profile(check.getCandidateEmail()))
                .toList();
    }

    private int completeness(AppUser user, List<String> suggestions) {
        int score = 0;
        score += present(user.getName(), suggestions, "Add your full legal name.");
        score += user.isEmailVerified() ? 15 : missing(suggestions, "Verify your email address.");
        score += user.isPhoneVerified() ? 10 : missing(suggestions, "Verify your phone number.");
        score += user.isResumeUploaded() ? 15 : missing(suggestions, "Upload and verify your resume.");
        score += user.getSkills() != null && !user.getSkills().isEmpty() ? 15 : missing(suggestions, "Add your core skills.");
        score += present(user.getEducation(), suggestions, "Add education details.");
        score += present(user.getExperience(), suggestions, "Add work/project experience.");
        score += present(user.getProfilePhotoUrl(), suggestions, "Upload a professional profile photo.");
        return Math.min(100, score);
    }

    private int present(String value, List<String> suggestions, String suggestion) {
        if (value != null && !value.isBlank()) {
            return 10;
        }
        suggestions.add(suggestion);
        return 0;
    }

    private int missing(List<String> suggestions, String suggestion) {
        suggestions.add(suggestion);
        return 0;
    }

    private AppUser findUser(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }

    private boolean containsAny(String text, String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank() && text.contains(value.toLowerCase(Locale.ROOT))) {
                return true;
            }
        }
        return false;
    }

    private String extractText(MultipartFile file) {
        try {
            return new String(file.getBytes(), StandardCharsets.UTF_8);
        } catch (Exception exception) {
            throw new IllegalArgumentException("Could not read resume file");
        }
    }

    private String secureToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }

    private String hash(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception exception) {
            throw new IllegalStateException("Hashing unavailable", exception);
        }
    }
}
