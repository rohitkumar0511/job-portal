package com.jobportal.service;

import com.jobportal.model.InterviewSlot;
import com.jobportal.model.Job;
import com.jobportal.model.JobApplication;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class CalendarService {
    public String createCalendarEvent(JobApplication application, Job job, InterviewSlot slot) {
        String provider = slot.getCalendarProvider() == null || slot.getCalendarProvider().isBlank()
                ? "LOCAL"
                : slot.getCalendarProvider().toUpperCase();
        return provider + "-INTERVIEW-" + job.getId() + "-" + application.getId() + "-" + UUID.randomUUID();
    }

    public String buildIcsDescription(JobApplication application, Job job, InterviewSlot slot) {
        return "BEGIN:VCALENDAR\n"
                + "VERSION:2.0\n"
                + "BEGIN:VEVENT\n"
                + "SUMMARY:Interview - " + job.getTitle() + "\n"
                + "DESCRIPTION:Candidate " + application.getCandidateName() + " with " + slot.getRecruiterEmail() + "\n"
                + "LOCATION:" + (slot.getMeetingLink() == null ? "Online" : slot.getMeetingLink()) + "\n"
                + "END:VEVENT\n"
                + "END:VCALENDAR";
    }
}
