export type Job = {
  id: number;
  title: string;
  company: string;
  location: string;
  type: string;
  category: string;
  salaryMin: number;
  salaryMax: number;
  experience: string;
  description: string;
  skills: string[];
  postedDate: string;
  recruiterEmail?: string;
  active?: boolean;
};

export type JobFilters = {
  keyword: string;
  location: string;
  type: string;
  category: string;
};

export type CreateJobPayload = Omit<Job, "id" | "postedDate" | "active">;

export type ApplicationStatus = "PENDING" | "ACCEPTED" | "REJECTED";

export type JobApplication = {
  id: number;
  jobId: number;
  candidateName: string;
  email: string;
  phone: string;
  resumeLink: string;
  coverLetter: string;
  status: ApplicationStatus;
  testAttemptId?: number;
  testScore?: number;
  proctoringSummary?: string;
  appliedAt: string;
};

export type CreateApplicationPayload = Omit<JobApplication, "id" | "status" | "appliedAt">;

export type PortalStats = {
  activeJobs: number;
  companies: number;
  applications: number;
  remoteJobs: number;
};

export type UserRole = "JOB_SEEKER" | "RECRUITER" | "ADMIN";

export type CurrentUser = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
};

export type LoginPayload = {
  email: string;
  password: string;
};

export type TrustProfile = {
  userId: number;
  name: string;
  email: string;
  role: UserRole;
  emailVerified: boolean;
  phoneVerified: boolean;
  verifiedBadge: boolean;
  profileCompleteness: number;
  resumeAuthenticityScore: number;
  suspicious: boolean;
  suggestions: string[];
  flags: string[];
};

export type ProfileUpdatePayload = {
  phone: string;
  skills: string[];
  education: string;
  experience: string;
  profilePhotoUrl: string;
};

export type ResumeAuthenticityCheck = {
  id: number;
  candidateEmail: string;
  fileName: string;
  authenticityScore: number;
  suspicious: boolean;
  flags: string[];
  suggestions: string[];
  checkedAt: string;
};

export type InterviewStatus = "AVAILABLE" | "SCHEDULED" | "RESCHEDULED" | "COMPLETED" | "CANCELLED";

export type InterviewSlot = {
  id: number;
  jobId: number;
  applicationId?: number;
  recruiterEmail: string;
  candidateEmail?: string;
  candidateName?: string;
  startTime: string;
  endTime: string;
  meetingLink?: string;
  calendarProvider?: string;
  calendarEventId?: string;
  recruiterNotes?: string;
  status: InterviewStatus;
  createdAt: string;
  updatedAt: string;
};

export type CreateInterviewSlotPayload = {
  jobId: number;
  recruiterEmail: string;
  startTime: string;
  endTime: string;
  meetingLink: string;
  calendarProvider: string;
};

export type MockInterviewType = "HR" | "TECHNICAL" | "BEHAVIORAL" | "CODING" | "MIXED";
export type MockInterviewStatus = "IN_PROGRESS" | "COMPLETED";

export type MockInterviewAnswer = {
  id: number;
  sessionId: number;
  questionIndex: number;
  question: string;
  answerText: string;
  answerSeconds: number;
  relevanceScore: number;
  technicalScore: number;
  clarityScore: number;
  confidenceScore: number;
  keywordScore: number;
  structureScore: number;
  grammarScore: number;
  timeScore: number;
  totalScore: number;
  feedback: string;
  expectedKeywords: string[];
};

export type MockInterviewSession = {
  id: number;
  candidateEmail: string;
  role: string;
  experienceLevel: string;
  interviewType: MockInterviewType;
  status: MockInterviewStatus;
  questions: string[];
  answers: MockInterviewAnswer[];
  overallScore: number;
  confidenceScore: number;
  communicationScore: number;
  technicalScore: number;
  timeManagementScore: number;
  summaryFeedback?: string;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  startedAt: string;
  completedAt?: string;
};

export type StartMockInterviewPayload = {
  candidateEmail: string;
  role: string;
  experienceLevel: string;
  interviewType: MockInterviewType;
};

export type SkillTestStatus = "IN_PROGRESS" | "PASSED" | "FAILED";

export type ProctoringEventType =
  | "WEBCAM_STARTED"
  | "WEBCAM_BLOCKED"
  | "FULLSCREEN_EXIT"
  | "TAB_SWITCH"
  | "COPY_PASTE_ATTEMPT"
  | "MULTIPLE_FACE_WARNING"
  | "TIME_EXPIRED"
  | "TEST_SUBMITTED";

export type TestQuestion = {
  id: string;
  question: string;
  options: string[];
};

export type SkillTestAttempt = {
  id: number;
  jobId: number;
  candidateEmail: string;
  attemptNumber: number;
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  passPercentage: number;
  status: SkillTestStatus;
  startedAt: string;
  expiresAt: string;
  submittedAt?: string;
  proctoringSummary?: string;
};

export type StartSkillTestResponse = {
  attemptId: number;
  jobId: number;
  candidateEmail: string;
  attemptNumber: number;
  timeLimitMinutes: number;
  passPercentage: number;
  expiresAt: string;
  questions: TestQuestion[];
};

export type SkillTestEligibility = {
  eligible: boolean;
  status: SkillTestStatus | null;
  score: number;
  attemptCount: number;
  maxAttempts: number;
  message: string;
  latestAttemptId: number | null;
};

export type ProctoringLog = {
  eventType: ProctoringEventType;
  message: string;
};

export type SkillTestReport = {
  attempt: SkillTestAttempt;
  logs: Array<ProctoringLog & { id: number; attemptId: number; createdAt: string }>;
};

export type ResumeJobMatch = {
  jobId: number;
  title: string;
  company: string;
  location: string;
  matchScore: number;
  matchingSkills: string[];
  missingSkills: string[];
};

export type ResumeAnalysis = {
  analysisId: number;
  candidateEmail: string;
  fileName: string;
  atsScore: number;
  extractedSkills: string[];
  missingSkills: string[];
  suggestions: string[];
  recommendedJobs: ResumeJobMatch[];
  analyzedAt: string;
};

export type ChatRoom = {
  id: number;
  applicationId: number;
  jobId: number;
  recruiterEmail: string;
  jobSeekerEmail: string;
  candidateName: string;
  jobTitle: string;
  active: boolean;
  createdAt: string;
  lastMessageAt: string;
};

export type ChatMessage = {
  id: number;
  roomId: number;
  senderEmail: string;
  recipientEmail: string;
  content: string;
  fileName?: string;
  fileUrl?: string;
  contentType?: string;
  createdAt: string;
  readAt?: string;
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";
export const API_ORIGIN = API_BASE_URL.replace(/\/api$/, "");

export const demoJobs: Job[] = [
  {
    id: 1,
    title: "Frontend React Developer",
    company: "NexaSoft Labs",
    location: "Bengaluru",
    type: "Full Time",
    category: "Engineering",
    salaryMin: 600000,
    salaryMax: 1100000,
    experience: "1-3 years",
    description: "Build responsive job search experiences with React and REST APIs.",
    skills: ["React", "JavaScript", "Tailwind"],
    postedDate: "2026-04-27",
  },
  {
    id: 2,
    title: "Java Spring Boot Developer",
    company: "CloudMatrix",
    location: "Pune",
    type: "Full Time",
    category: "Engineering",
    salaryMin: 750000,
    salaryMax: 1400000,
    experience: "2-5 years",
    description: "Design REST services, business logic, and integrations using Spring Boot.",
    skills: ["Java", "Spring Boot", "REST"],
    postedDate: "2026-04-25",
  },
  {
    id: 3,
    title: "UI/UX Designer",
    company: "BrightHire",
    location: "Remote",
    type: "Remote",
    category: "Design",
    salaryMin: 450000,
    salaryMax: 900000,
    experience: "1-4 years",
    description: "Create polished hiring dashboards, candidate flows, and design systems.",
    skills: ["Figma", "Research", "Prototyping"],
    postedDate: "2026-04-23",
  },
];

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "Request failed");
  }

  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return response.json() as Promise<T>;
  }

  return response.text() as Promise<T>;
}

export function getJobs(filters: JobFilters): Promise<Job[]> {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value && value !== "All") {
      params.set(key, value);
    }
  });

  const query = params.toString();
  return request<Job[]>(`/jobs${query ? `?${query}` : ""}`);
}

export function createJob(job: CreateJobPayload): Promise<Job> {
  return request<Job>("/jobs", {
    method: "POST",
    body: JSON.stringify(job),
  });
}

export function applyForJob(application: CreateApplicationPayload): Promise<JobApplication> {
  return request<JobApplication>("/applications", {
    method: "POST",
    body: JSON.stringify(application),
  });
}

export function getSkillTestEligibility(jobId: number, candidateEmail: string): Promise<SkillTestEligibility> {
  const params = new URLSearchParams({ jobId: String(jobId), candidateEmail });
  return request<SkillTestEligibility>(`/tests/eligibility?${params.toString()}`);
}

export function startSkillTest(jobId: number, candidateEmail: string): Promise<StartSkillTestResponse> {
  return request<StartSkillTestResponse>("/tests/start", {
    method: "POST",
    body: JSON.stringify({ jobId, candidateEmail }),
  });
}

export function submitSkillTest(
  attemptId: number,
  answers: Array<{ questionId: string; answer: string }>,
  logs: ProctoringLog[],
): Promise<SkillTestAttempt> {
  return request<SkillTestAttempt>(`/tests/${attemptId}/submit`, {
    method: "POST",
    body: JSON.stringify({ answers, logs }),
  });
}

export async function logProctoringEvent(attemptId: number, log: ProctoringLog): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/tests/${attemptId}/logs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(log),
  });

  if (!response.ok) {
    throw new Error("Could not log proctoring event");
  }
}

export function getRecruiterTestReports(recruiterEmail: string): Promise<SkillTestReport[]> {
  const params = new URLSearchParams({ recruiterEmail });
  return request<SkillTestReport[]>(`/tests/reports?${params.toString()}`);
}

export async function analyzeResume(file: File, candidateEmail: string, targetJobId?: number): Promise<ResumeAnalysis> {
  const formData = new FormData();
  formData.set("file", file);
  const params = new URLSearchParams({ candidateEmail });
  if (targetJobId) {
    params.set("targetJobId", String(targetJobId));
  }

  const response = await fetch(`${API_BASE_URL}/resumes/analyze?${params.toString()}`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "Could not analyze resume");
  }

  return response.json() as Promise<ResumeAnalysis>;
}

export function getApplications(filters: { jobId?: number; seekerEmail?: string; recruiterEmail?: string } = {}): Promise<JobApplication[]> {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) {
      params.set(key, String(value));
    }
  });

  const query = params.toString();
  return request<JobApplication[]>(`/applications${query ? `?${query}` : ""}`);
}

export function updateApplicationStatus(id: number, status: ApplicationStatus): Promise<JobApplication> {
  return request<JobApplication>(`/applications/${id}/status`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });
}

export async function deleteApplication(id: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/applications/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error("Could not delete application");
  }
}

export function getStats(): Promise<PortalStats> {
  return request<PortalStats>("/stats");
}

export function login(payload: LoginPayload): Promise<CurrentUser> {
  return request<CurrentUser>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function requestOtp(email: string): Promise<string> {
  return request<string>("/auth/otp/request", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function verifyOtp(email: string, otp: string): Promise<CurrentUser> {
  return request<CurrentUser>("/auth/otp/verify", {
    method: "POST",
    body: JSON.stringify({ email, otp }),
  });
}

export function getTrustProfile(email: string): Promise<TrustProfile> {
  const params = new URLSearchParams({ email });
  return request<TrustProfile>(`/trust/profile?${params.toString()}`);
}

export function updateTrustProfile(email: string, payload: ProfileUpdatePayload): Promise<TrustProfile> {
  const params = new URLSearchParams({ email });
  return request<TrustProfile>(`/trust/profile?${params.toString()}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function sendVerificationEmail(email: string): Promise<string> {
  const params = new URLSearchParams({ email });
  return request<string>(`/trust/email/send?${params.toString()}`, {
    method: "POST",
  });
}

export function verifyEmailToken(token: string): Promise<string> {
  const params = new URLSearchParams({ token });
  return request<string>(`/trust/email/verify?${params.toString()}`, {
    method: "POST",
  });
}

export async function analyzeResumeAuthenticity(email: string, file: File): Promise<ResumeAuthenticityCheck> {
  const formData = new FormData();
  formData.set("file", file);
  const params = new URLSearchParams({ email });
  const response = await fetch(`${API_BASE_URL}/trust/resume-authenticity?${params.toString()}`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "Could not verify resume authenticity");
  }

  return response.json() as Promise<ResumeAuthenticityCheck>;
}

export function getSuspiciousProfiles(): Promise<TrustProfile[]> {
  return request<TrustProfile[]>("/trust/suspicious");
}

export function getChatRooms(userEmail: string): Promise<ChatRoom[]> {
  const params = new URLSearchParams({ userEmail });
  return request<ChatRoom[]>(`/chat/rooms?${params.toString()}`);
}

export function createChatRoomFromApplication(applicationId: number): Promise<ChatRoom> {
  return request<ChatRoom>(`/chat/rooms/from-application/${applicationId}`, {
    method: "POST",
  });
}

export function getChatMessages(roomId: number, userEmail: string): Promise<ChatMessage[]> {
  const params = new URLSearchParams({ userEmail });
  return request<ChatMessage[]>(`/chat/rooms/${roomId}/messages?${params.toString()}`);
}

export function sendChatMessage(roomId: number, senderEmail: string, content: string): Promise<ChatMessage> {
  return request<ChatMessage>(`/chat/rooms/${roomId}/messages`, {
    method: "POST",
    body: JSON.stringify({ senderEmail, content }),
  });
}

export async function uploadChatFile(roomId: number, senderEmail: string, file: File): Promise<ChatMessage> {
  const formData = new FormData();
  formData.set("file", file);
  const params = new URLSearchParams({ senderEmail });
  const response = await fetch(`${API_BASE_URL}/chat/rooms/${roomId}/files?${params.toString()}`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "Could not upload file");
  }

  return response.json() as Promise<ChatMessage>;
}

export function createInterviewSlot(payload: CreateInterviewSlotPayload): Promise<InterviewSlot> {
  return request<InterviewSlot>("/interviews/slots", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getRecruiterInterviews(recruiterEmail: string): Promise<InterviewSlot[]> {
  const params = new URLSearchParams({ recruiterEmail });
  return request<InterviewSlot[]>(`/interviews/recruiter?${params.toString()}`);
}

export function getCandidateInterviews(candidateEmail: string): Promise<InterviewSlot[]> {
  const params = new URLSearchParams({ candidateEmail });
  return request<InterviewSlot[]>(`/interviews/candidate?${params.toString()}`);
}

export function getAvailableInterviewSlots(applicationId: number, candidateEmail: string): Promise<InterviewSlot[]> {
  const params = new URLSearchParams({ applicationId: String(applicationId), candidateEmail });
  return request<InterviewSlot[]>(`/interviews/available?${params.toString()}`);
}

export function bookInterviewSlot(slotId: number, applicationId: number, candidateEmail: string): Promise<InterviewSlot> {
  return request<InterviewSlot>(`/interviews/slots/${slotId}/book`, {
    method: "POST",
    body: JSON.stringify({ applicationId, candidateEmail }),
  });
}

export function updateInterviewSlot(
  slotId: number,
  payload: Partial<Pick<InterviewSlot, "startTime" | "endTime" | "meetingLink" | "recruiterNotes" | "status">>,
): Promise<InterviewSlot> {
  return request<InterviewSlot>(`/interviews/${slotId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function cancelInterview(slotId: number): Promise<InterviewSlot> {
  return request<InterviewSlot>(`/interviews/${slotId}/cancel`, {
    method: "POST",
  });
}

export function startMockInterview(payload: StartMockInterviewPayload): Promise<MockInterviewSession> {
  return request<MockInterviewSession>("/mock-interviews/start", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function submitMockInterviewAnswer(
  sessionId: number,
  payload: { questionIndex: number; question: string; answerText: string; answerSeconds: number },
): Promise<MockInterviewAnswer> {
  return request<MockInterviewAnswer>(`/mock-interviews/${sessionId}/answers`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function completeMockInterview(sessionId: number): Promise<MockInterviewSession> {
  return request<MockInterviewSession>(`/mock-interviews/${sessionId}/complete`, {
    method: "POST",
  });
}

export function getMockInterviewHistory(candidateEmail: string): Promise<MockInterviewSession[]> {
  const params = new URLSearchParams({ candidateEmail });
  return request<MockInterviewSession[]>(`/mock-interviews/history?${params.toString()}`);
}
