package com.jobportal.service;

import com.jobportal.model.Job;
import com.jobportal.model.JobApplication;
import com.jobportal.model.InterviewSlot;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {
    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    public EmailService(ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.mailSenderProvider = mailSenderProvider;
    }

    public void sendAcceptanceEmail(JobApplication application, Job job) {
        sendStatusEmail(
                application,
                "Application accepted - " + job.getTitle(),
                "Congratulations " + application.getCandidateName() + ",\n\n"
                        + "Your application for " + job.getTitle() + " at " + job.getCompany()
                        + " has been accepted. The recruiter will contact you with the next steps.\n\n"
                        + "Regards,\nJob Portal Team"
        );
    }

    public void sendRejectionEmail(JobApplication application, Job job) {
        sendStatusEmail(
                application,
                "Application update - " + job.getTitle(),
                "Hello " + application.getCandidateName() + ",\n\n"
                        + "Thank you for applying for " + job.getTitle() + " at " + job.getCompany()
                        + ". After review, the recruiter has decided not to move forward with this application.\n\n"
                        + "Regards,\nJob Portal Team"
        );
    }

    public void sendVerificationEmail(String email, String token) {
        sendPlainEmail(
                email,
                "Verify your Job Portal account",
                "Welcome to HireNest.\n\nUse this secure verification token to verify your email:\n\n"
                        + token
                        + "\n\nThis token expires in 24 hours.\n\nRegards,\nJob Portal Team"
        );
    }

    public void sendOtpEmail(String email, String otp) {
        sendPlainEmail(
                email,
                "Your Job Portal login OTP",
                "Your one-time login code is: " + otp + "\n\nThis OTP expires in 10 minutes. Do not share it with anyone."
        );
    }

    public void sendInterviewConfirmation(JobApplication application, Job job, InterviewSlot slot) {
        String details = "Interview for " + job.getTitle() + " at " + job.getCompany()
                + "\nTime: " + slot.getStartTime() + " to " + slot.getEndTime()
                + "\nMeeting link: " + safe(slot.getMeetingLink());
        sendPlainEmail(application.getEmail(), "Interview scheduled - " + job.getTitle(),
                "Hello " + application.getCandidateName() + ",\n\n" + details + "\n\nRegards,\nJob Portal Team");
        sendPlainEmail(slot.getRecruiterEmail(), "Interview scheduled with " + application.getCandidateName(),
                details + "\nCandidate: " + application.getEmail() + "\n\nRegards,\nJob Portal Team");
    }

    public void sendInterviewUpdate(JobApplication application, Job job, InterviewSlot slot, String action) {
        String details = "Interview " + action + " for " + job.getTitle()
                + "\nTime: " + slot.getStartTime() + " to " + slot.getEndTime()
                + "\nMeeting link: " + safe(slot.getMeetingLink());
        sendPlainEmail(application.getEmail(), "Interview " + action + " - " + job.getTitle(), details);
        sendPlainEmail(slot.getRecruiterEmail(), "Interview " + action + " - " + application.getCandidateName(), details);
    }

    private void sendStatusEmail(JobApplication application, String subject, String body) {
        sendPlainEmail(application.getEmail(), subject, body);
    }

    private void sendPlainEmail(String to, String subject, String body) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null) {
            return;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);
            mailSender.send(message);
        } catch (RuntimeException ignored) {
            // Email delivery should not roll back user workflows in local/demo mode.
        }
    }

    private String safe(String value) {
        return value == null || value.isBlank() ? "To be shared by recruiter" : value;
    }
}
