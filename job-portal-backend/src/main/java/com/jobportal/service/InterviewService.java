package com.jobportal.service;

import com.jobportal.model.ApplicationStatus;
import com.jobportal.model.BookInterviewSlotRequest;
import com.jobportal.model.CreateInterviewSlotRequest;
import com.jobportal.model.InterviewSlot;
import com.jobportal.model.InterviewStatus;
import com.jobportal.model.Job;
import com.jobportal.model.JobApplication;
import com.jobportal.model.UpdateInterviewRequest;
import com.jobportal.repository.InterviewSlotRepository;
import com.jobportal.repository.JobApplicationRepository;
import com.jobportal.repository.JobRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional
public class InterviewService {
    private static final List<InterviewStatus> BOOKED_STATUSES = List.of(InterviewStatus.SCHEDULED, InterviewStatus.RESCHEDULED);

    private final InterviewSlotRepository interviewRepository;
    private final JobApplicationRepository applicationRepository;
    private final JobRepository jobRepository;
    private final EmailService emailService;
    private final CalendarService calendarService;

    public InterviewService(InterviewSlotRepository interviewRepository,
                            JobApplicationRepository applicationRepository,
                            JobRepository jobRepository,
                            EmailService emailService,
                            CalendarService calendarService) {
        this.interviewRepository = interviewRepository;
        this.applicationRepository = applicationRepository;
        this.jobRepository = jobRepository;
        this.emailService = emailService;
        this.calendarService = calendarService;
    }

    public InterviewSlot createSlot(CreateInterviewSlotRequest request) {
        Job job = jobRepository.findById(request.jobId()).orElseThrow(() -> new IllegalArgumentException("Job not found"));
        if (job.getRecruiterEmail() == null || !job.getRecruiterEmail().equalsIgnoreCase(request.recruiterEmail())) {
            throw new IllegalArgumentException("Recruiter can only create slots for their own jobs");
        }
        validateTime(request.startTime(), request.endTime());
        if (interviewRepository.existsByRecruiterEmailIgnoreCaseAndStatusInAndStartTimeLessThanAndEndTimeGreaterThan(
                request.recruiterEmail(), BOOKED_STATUSES, request.endTime(), request.startTime())) {
            throw new IllegalArgumentException("Recruiter already has an interview during this time");
        }

        InterviewSlot slot = new InterviewSlot();
        slot.setJobId(request.jobId());
        slot.setRecruiterEmail(request.recruiterEmail());
        slot.setStartTime(request.startTime());
        slot.setEndTime(request.endTime());
        slot.setMeetingLink(request.meetingLink());
        slot.setCalendarProvider(request.calendarProvider() == null ? "LOCAL" : request.calendarProvider());
        slot.setStatus(InterviewStatus.AVAILABLE);
        return interviewRepository.save(slot);
    }

    public InterviewSlot bookSlot(Long slotId, BookInterviewSlotRequest request) {
        InterviewSlot slot = interviewRepository.findById(slotId).orElseThrow(() -> new IllegalArgumentException("Interview slot not found"));
        if (slot.getStatus() != InterviewStatus.AVAILABLE) {
            throw new IllegalArgumentException("Interview slot is already booked");
        }
        JobApplication application = applicationRepository.findById(request.applicationId())
                .orElseThrow(() -> new IllegalArgumentException("Application not found"));
        if (!application.getEmail().equalsIgnoreCase(request.candidateEmail())) {
            throw new IllegalArgumentException("Candidate can only book their own interview");
        }
        if (!application.getJobId().equals(slot.getJobId())) {
            throw new IllegalArgumentException("Slot does not belong to this application job");
        }
        if (application.getStatus() != ApplicationStatus.ACCEPTED) {
            throw new IllegalArgumentException("Only accepted or shortlisted candidates can book interviews");
        }
        if (interviewRepository.existsByApplicationIdAndStatusIn(application.getId(), BOOKED_STATUSES)) {
            throw new IllegalArgumentException("This application already has an active interview");
        }

        Job job = jobRepository.findById(application.getJobId()).orElseThrow(() -> new IllegalArgumentException("Job not found"));
        slot.setApplicationId(application.getId());
        slot.setCandidateEmail(application.getEmail());
        slot.setCandidateName(application.getCandidateName());
        slot.setStatus(InterviewStatus.SCHEDULED);
        slot.setCalendarEventId(calendarService.createCalendarEvent(application, job, slot));
        slot.setUpdatedAt(LocalDateTime.now());
        InterviewSlot saved = interviewRepository.save(slot);
        emailService.sendInterviewConfirmation(application, job, saved);
        return saved;
    }

    public InterviewSlot update(Long slotId, UpdateInterviewRequest request) {
        InterviewSlot slot = interviewRepository.findById(slotId).orElseThrow(() -> new IllegalArgumentException("Interview not found"));
        boolean rescheduled = request.startTime() != null || request.endTime() != null;
        LocalDateTime start = request.startTime() == null ? slot.getStartTime() : request.startTime();
        LocalDateTime end = request.endTime() == null ? slot.getEndTime() : request.endTime();
        validateTime(start, end);

        slot.setStartTime(start);
        slot.setEndTime(end);
        if (request.meetingLink() != null) {
            slot.setMeetingLink(request.meetingLink());
        }
        if (request.recruiterNotes() != null) {
            slot.setRecruiterNotes(request.recruiterNotes());
        }
        if (request.status() != null) {
            slot.setStatus(request.status());
        } else if (rescheduled && slot.getStatus() != InterviewStatus.AVAILABLE) {
            slot.setStatus(InterviewStatus.RESCHEDULED);
        }
        slot.setUpdatedAt(LocalDateTime.now());
        InterviewSlot saved = interviewRepository.save(slot);
        notifyUpdate(saved, rescheduled ? "rescheduled" : "updated");
        return saved;
    }

    public InterviewSlot cancel(Long slotId) {
        InterviewSlot slot = interviewRepository.findById(slotId).orElseThrow(() -> new IllegalArgumentException("Interview not found"));
        slot.setStatus(InterviewStatus.CANCELLED);
        slot.setUpdatedAt(LocalDateTime.now());
        InterviewSlot saved = interviewRepository.save(slot);
        notifyUpdate(saved, "cancelled");
        return saved;
    }

    public List<InterviewSlot> recruiterInterviews(String recruiterEmail) {
        return interviewRepository.findByRecruiterEmailIgnoreCaseOrderByStartTimeAsc(recruiterEmail);
    }

    public List<InterviewSlot> candidateInterviews(String candidateEmail) {
        return interviewRepository.findByCandidateEmailIgnoreCaseOrderByStartTimeAsc(candidateEmail);
    }

    public List<InterviewSlot> availableSlots(Long applicationId, String candidateEmail) {
        JobApplication application = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new IllegalArgumentException("Application not found"));
        if (!application.getEmail().equalsIgnoreCase(candidateEmail)) {
            throw new IllegalArgumentException("Candidate can only view slots for their own application");
        }
        if (application.getStatus() != ApplicationStatus.ACCEPTED) {
            return List.of();
        }
        return interviewRepository.findByJobIdAndStatusOrderByStartTimeAsc(application.getJobId(), InterviewStatus.AVAILABLE);
    }

    private void notifyUpdate(InterviewSlot slot, String action) {
        if (slot.getApplicationId() == null) {
            return;
        }
        applicationRepository.findById(slot.getApplicationId()).ifPresent(application ->
                jobRepository.findById(application.getJobId()).ifPresent(job ->
                        emailService.sendInterviewUpdate(application, job, slot, action)));
    }

    private void validateTime(LocalDateTime start, LocalDateTime end) {
        if (start == null || end == null || !end.isAfter(start)) {
            throw new IllegalArgumentException("Interview end time must be after start time");
        }
        if (start.isBefore(LocalDateTime.now().minusMinutes(5))) {
            throw new IllegalArgumentException("Interview slot must be in the future");
        }
    }
}
