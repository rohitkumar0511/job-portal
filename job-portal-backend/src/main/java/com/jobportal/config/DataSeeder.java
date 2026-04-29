package com.jobportal.config;

import com.jobportal.model.AppUser;
import com.jobportal.model.Job;
import com.jobportal.model.UserRole;
import com.jobportal.repository.AppUserRepository;
import com.jobportal.repository.JobRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {
    private final JobRepository jobRepository;
    private final AppUserRepository appUserRepository;
    private final JdbcTemplate jdbcTemplate;

    public DataSeeder(JobRepository jobRepository, AppUserRepository appUserRepository, JdbcTemplate jdbcTemplate) {
        this.jobRepository = jobRepository;
        this.appUserRepository = appUserRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(String... args) {
        normalizeExistingData();
        seedUsers();
        seedJobs();
    }

    private void normalizeExistingData() {
        jdbcTemplate.execute("update job_application set status = 'PENDING' where status not in ('PENDING', 'ACCEPTED', 'REJECTED')");
    }

    private void seedUsers() {
        if (appUserRepository.count() > 0) {
            appUserRepository.findAll().forEach(user -> {
                if (user.getEmail().equalsIgnoreCase("recruiter@jobportal.com") || user.getEmail().equalsIgnoreCase("admin@jobportal.com")) {
                    user.setEmailVerified(true);
                    appUserRepository.save(user);
                }
            });
            return;
        }

        AppUser seeker = new AppUser(null, "Aarav Jobseeker", "seeker@jobportal.com", "seeker123", UserRole.JOB_SEEKER);
        seeker.setPhone("+91 90000 00001");
        seeker.setSkills(List.of("React", "Java", "SQL"));
        seeker.setEducation("B.Tech Computer Science");
        seeker.setExperience("Frontend projects and internship experience");

        AppUser recruiter = new AppUser(null, "Riya Recruiter", "recruiter@jobportal.com", "recruiter123", UserRole.RECRUITER);
        recruiter.setEmailVerified(true);
        recruiter.setPhone("+91 90000 00002");
        recruiter.setPhoneVerified(true);

        AppUser admin = new AppUser(null, "Rohit Admin", "admin@jobportal.com", "admin123", UserRole.ADMIN);
        admin.setEmailVerified(true);
        admin.setPhoneVerified(true);

        appUserRepository.saveAll(List.of(seeker, recruiter, admin));
    }

    private void seedJobs() {
        if (jobRepository.count() > 0) {
            jobRepository.findAll().stream()
                    .filter(job -> job.getRecruiterEmail() == null || job.getRecruiterEmail().isBlank())
                    .forEach(job -> {
                        job.setRecruiterEmail("recruiter@jobportal.com");
                        jobRepository.save(job);
                    });
            return;
        }

        jobRepository.saveAll(List.of(
                new Job(null, "Frontend React Developer", "NexaSoft Labs", "Bengaluru", "Full Time", "Engineering",
                        600000, 1100000, "1-3 years", "Build responsive job search experiences with React and REST APIs.",
                        List.of("React", "JavaScript", "Tailwind"), LocalDate.now().minusDays(2), "recruiter@jobportal.com"),
                new Job(null, "Java Spring Boot Developer", "CloudMatrix", "Pune", "Full Time", "Engineering",
                        750000, 1400000, "2-5 years", "Design REST services, business logic, and integrations using Spring Boot.",
                        List.of("Java", "Spring Boot", "REST"), LocalDate.now().minusDays(4), "recruiter@jobportal.com"),
                new Job(null, "UI/UX Designer", "BrightHire", "Remote", "Remote", "Design",
                        450000, 900000, "1-4 years", "Create polished hiring dashboards, candidate flows, and design systems.",
                        List.of("Figma", "Research", "Prototyping"), LocalDate.now().minusDays(6), "recruiter@jobportal.com"),
                new Job(null, "Data Analyst", "TalentBridge", "Hyderabad", "Internship", "Analytics",
                        250000, 450000, "0-1 years", "Analyze hiring metrics and turn datasets into useful business reports.",
                        List.of("SQL", "Excel", "Power BI"), LocalDate.now().minusDays(8), "recruiter@jobportal.com"),
                new Job(null, "HR Recruiter", "PeopleStack", "Delhi", "Part Time", "Human Resources",
                        300000, 550000, "1-2 years", "Source candidates, coordinate interviews, and support onboarding.",
                        List.of("Screening", "Communication", "ATS"), LocalDate.now().minusDays(10), "recruiter@jobportal.com"),
                new Job(null, "Backend API Intern", "CodeCraft", "Chennai", "Internship", "Engineering",
                        180000, 300000, "0-1 years", "Support API development, testing, documentation, and bug fixing.",
                        List.of("Java", "SQL", "Git"), LocalDate.now().minusDays(12), "recruiter@jobportal.com")
        ));
    }
}
