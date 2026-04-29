package com.jobportal.service;

import com.jobportal.model.ApplicationStatus;
import com.jobportal.model.Job;
import com.jobportal.model.JobApplication;
import com.jobportal.model.PortalStats;
import com.jobportal.repository.JobApplicationRepository;
import com.jobportal.repository.JobRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
public class JobService {
    private final JobRepository jobRepository;
    private final JobApplicationRepository applicationRepository;
    private final EmailService emailService;
    private final SkillTestService skillTestService;
    private final ChatService chatService;

    public JobService(JobRepository jobRepository, JobApplicationRepository applicationRepository, EmailService emailService, SkillTestService skillTestService, ChatService chatService) {
        this.jobRepository = jobRepository;
        this.applicationRepository = applicationRepository;
        this.emailService = emailService;
        this.skillTestService = skillTestService;
        this.chatService = chatService;
    }

    public List<Job> findJobs(String keyword, String location, String type, String category) {
        return jobRepository.findAll().stream()
                .filter(Job::isActive)
                .filter(job -> matchesKeyword(job, keyword))
                .filter(job -> matches(job.getLocation(), location))
                .filter(job -> matches(job.getType(), type))
                .filter(job -> matches(job.getCategory(), category))
                .sorted(Comparator.comparing(Job::getPostedDate).reversed())
                .toList();
    }

    public Optional<Job> findById(Long id) {
        return jobRepository.findById(id);
    }

    public Job save(Job job) {
        if (job.getPostedDate() == null) {
            job.setPostedDate(LocalDate.now());
        }
        if (job.getSkills() == null) {
            job.setSkills(List.of());
        }
        return jobRepository.save(job);
    }

    public Optional<Job> update(Long id, Job updated) {
        return jobRepository.findById(id).map(existing -> {
            existing.setTitle(updated.getTitle());
            existing.setCompany(updated.getCompany());
            existing.setLocation(updated.getLocation());
            existing.setType(updated.getType());
            existing.setCategory(updated.getCategory());
            existing.setSalaryMin(updated.getSalaryMin());
            existing.setSalaryMax(updated.getSalaryMax());
            existing.setExperience(updated.getExperience());
            existing.setDescription(updated.getDescription());
            existing.setSkills(updated.getSkills() == null ? List.of() : updated.getSkills());
            existing.setRecruiterEmail(updated.getRecruiterEmail());
            existing.setActive(updated.isActive());
            return jobRepository.save(existing);
        });
    }

    public boolean delete(Long id) {
        return jobRepository.findById(id).map(job -> {
            job.setActive(false);
            jobRepository.save(job);
            return true;
        }).orElse(false);
    }

    public JobApplication apply(JobApplication application) {
        if (!jobRepository.existsById(application.getJobId())) {
            throw new IllegalArgumentException("Job not found");
        }
        if (!skillTestService.hasPassed(application.getJobId(), application.getEmail(), application.getTestAttemptId())) {
            throw new IllegalArgumentException("Pass the proctored eligibility test before applying");
        }
        if (application.getTestAttemptId() != null) {
            skillTestService.findAttempt(application.getTestAttemptId()).ifPresent(attempt -> {
                application.setTestScore(attempt.getScore());
                application.setProctoringSummary(attempt.getProctoringSummary());
            });
        }
        application.setAppliedAt(LocalDateTime.now());
        application.setStatus(ApplicationStatus.PENDING);
        return applicationRepository.save(application);
    }

    public List<JobApplication> applications(Long jobId, String seekerEmail, String recruiterEmail) {
        if (jobId != null) {
            return applicationRepository.findByJobIdOrderByAppliedAtDesc(jobId);
        }
        if (!isBlank(seekerEmail)) {
            return applicationRepository.findByEmailIgnoreCaseOrderByAppliedAtDesc(seekerEmail);
        }
        if (!isBlank(recruiterEmail)) {
            List<Long> jobIds = jobRepository.findByRecruiterEmailIgnoreCase(recruiterEmail).stream()
                    .map(Job::getId)
                    .toList();
            return jobIds.isEmpty() ? List.of() : applicationRepository.findByJobIdInOrderByAppliedAtDesc(jobIds);
        }
        return applicationRepository.findAll().stream()
                .sorted(Comparator.comparing(JobApplication::getAppliedAt).reversed())
                .toList();
    }

    public Optional<JobApplication> updateApplicationStatus(Long id, ApplicationStatus status) {
        return applicationRepository.findById(id).map(application -> {
            application.setStatus(status);
            JobApplication saved = applicationRepository.save(application);
            jobRepository.findById(saved.getJobId()).ifPresent(job -> {
                if (status == ApplicationStatus.ACCEPTED) {
                    emailService.sendAcceptanceEmail(saved, job);
                    chatService.createRoomForApplication(saved.getId());
                }
                if (status == ApplicationStatus.REJECTED) {
                    emailService.sendRejectionEmail(saved, job);
                }
            });
            return saved;
        });
    }

    public boolean deleteApplication(Long id) {
        if (!applicationRepository.existsById(id)) {
            return false;
        }
        applicationRepository.deleteById(id);
        return true;
    }

    public PortalStats stats() {
        List<Job> jobs = jobRepository.findAll();
        int activeJobs = (int) jobs.stream().filter(Job::isActive).count();
        int companies = (int) jobs.stream().filter(Job::isActive).map(Job::getCompany).distinct().count();
        int remote = (int) jobs.stream()
                .filter(Job::isActive)
                .filter(job -> job.getLocation().equalsIgnoreCase("Remote") || job.getType().equalsIgnoreCase("Remote"))
                .count();
        return new PortalStats(activeJobs, companies, (int) applicationRepository.count(), remote);
    }

    private boolean matchesKeyword(Job job, String keyword) {
        if (isBlank(keyword)) {
            return true;
        }
        String value = keyword.toLowerCase(Locale.ROOT);
        return contains(job.getTitle(), value)
                || contains(job.getCompany(), value)
                || contains(job.getDescription(), value)
                || contains(String.join(" ", job.getSkills()), value);
    }

    private boolean matches(String field, String filter) {
        return isBlank(filter) || field.equalsIgnoreCase(filter);
    }

    private boolean contains(String field, String value) {
        return field != null && field.toLowerCase(Locale.ROOT).contains(value);
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty() || value.equalsIgnoreCase("All");
    }
}
