# Interview Scheduling System

## Workflow
1. Recruiter accepts a candidate application.
2. Recruiter creates interview slots for their own job.
3. Candidate opens the Interviews dashboard and loads available slots for an accepted application.
4. Candidate books one slot.
5. Backend prevents double booking and marks the slot `SCHEDULED`.
6. Confirmation emails are sent to recruiter and candidate.
7. Both dashboards show the interview with status, meeting link, calendar event id, and notes.

## REST Endpoints
- `POST /api/interviews/slots` creates a recruiter slot.
- `GET /api/interviews/recruiter?recruiterEmail=...` lists recruiter calendar items.
- `GET /api/interviews/candidate?candidateEmail=...` lists candidate interviews.
- `GET /api/interviews/available?applicationId=...&candidateEmail=...` lists bookable slots.
- `POST /api/interviews/slots/{slotId}/book` books a slot for an accepted application.
- `PUT /api/interviews/{slotId}` updates status, notes, meeting link, or reschedules.
- `POST /api/interviews/{slotId}/cancel` cancels an interview.

## Example Create Slot Request
```json
{
  "jobId": 1,
  "recruiterEmail": "recruiter@jobportal.com",
  "startTime": "2026-05-01T10:00:00",
  "endTime": "2026-05-01T10:30:00",
  "meetingLink": "https://meet.google.com/demo-job-portal",
  "calendarProvider": "Google Meet"
}
```

## Validation Rules
- Recruiters can create slots only for jobs they own.
- End time must be after start time.
- Past slots are rejected.
- Candidates can book only their own accepted applications.
- A slot can be booked only once.
- One active interview is allowed per application.
- Recruiter overlapping active interviews are rejected during slot creation.

## Calendar Integration
`CalendarService` currently generates a local calendar event id and ICS-style description. In production, replace it with Google Calendar or Outlook API calls using OAuth tokens stored per recruiter.

## Security Notes
- Replace email query parameters with authenticated JWT identity claims.
- Authorize recruiter/candidate actions server-side by role and ownership.
- Store calendar OAuth refresh tokens encrypted.
- Add scheduled reminder jobs for 24-hour and 1-hour reminders.
- Audit all reschedule/cancel actions.
