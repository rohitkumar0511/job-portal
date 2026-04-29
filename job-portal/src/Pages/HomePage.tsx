import { useEffect, useMemo, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import {
  IconAlertTriangle,
  IconBriefcase,
  IconBuildingSkyscraper,
  IconCalendar,
  IconCircleCheck,
  IconClock,
  IconCurrencyRupee,
  IconFileText,
  IconLock,
  IconMail,
  IconMessageCircle,
  IconMapPin,
  IconPaperclip,
  IconSearch,
  IconSend,
  IconShieldCheck,
  IconSparkles,
  IconVideo,
  IconUserShield,
  IconUsers,
  IconX,
} from "@tabler/icons-react";
import Header from "../Header/Header";
import {
  applyForJob,
  analyzeResume,
  createJob,
  createChatRoomFromApplication,
  deleteApplication,
  demoJobs,
  getApplications,
  getChatMessages,
  getChatRooms,
  getJobs,
  getRecruiterTestReports,
  getSkillTestEligibility,
  getStats,
  logProctoringEvent,
  login,
  sendChatMessage,
  startSkillTest,
  submitSkillTest,
  updateApplicationStatus,
  uploadChatFile,
  API_ORIGIN,
  analyzeResumeAuthenticity,
  bookInterviewSlot,
  cancelInterview,
  completeMockInterview,
  createInterviewSlot,
  getMockInterviewHistory,
  getAvailableInterviewSlots,
  type ApplicationStatus,
  type ChatMessage,
  type ChatRoom,
  type CreateInterviewSlotPayload,
  type CreateApplicationPayload,
  type CreateJobPayload,
  type CurrentUser,
  type InterviewSlot,
  type InterviewStatus,
  type Job,
  type JobApplication,
  type JobFilters,
  type LoginPayload,
  type MockInterviewAnswer,
  type MockInterviewSession,
  type MockInterviewType,
  type PortalStats,
  type ProfileUpdatePayload,
  type ProctoringLog,
  type ResumeAnalysis,
  type ResumeAuthenticityCheck,
  type SkillTestAttempt,
  type SkillTestEligibility,
  type SkillTestReport,
  type StartSkillTestResponse,
  type TrustProfile,
  type UserRole,
  getSuspiciousProfiles,
  getCandidateInterviews,
  getRecruiterInterviews,
  getTrustProfile,
  requestOtp,
  sendVerificationEmail,
  startMockInterview,
  submitMockInterviewAnswer,
  updateTrustProfile,
  updateInterviewSlot,
  verifyEmailToken,
  verifyOtp,
} from "../services/api";

type JobForm = {
  title: string;
  company: string;
  location: string;
  type: string;
  category: string;
  salaryMin: string;
  salaryMax: string;
  experience: string;
  description: string;
  skills: string;
};

type ApplicationForm = {
  candidateName: string;
  email: string;
  phone: string;
  resumeLink: string;
  coverLetter: string;
};

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
};

const initialFilters: JobFilters = {
  keyword: "",
  location: "All",
  type: "All",
  category: "All",
};

const initialJobForm: JobForm = {
  title: "",
  company: "",
  location: "",
  type: "Full Time",
  category: "Engineering",
  salaryMin: "",
  salaryMax: "",
  experience: "",
  description: "",
  skills: "",
};

const initialApplication: ApplicationForm = {
  candidateName: "",
  email: "",
  phone: "",
  resumeLink: "",
  coverLetter: "",
};

const initialProfileForm: ProfileUpdatePayload = {
  phone: "",
  skills: [],
  education: "",
  experience: "",
  profilePhotoUrl: "",
};

const initialInterviewForm: CreateInterviewSlotPayload = {
  jobId: demoJobs[0]?.id || 1,
  recruiterEmail: "",
  startTime: "",
  endTime: "",
  meetingLink: "",
  calendarProvider: "Google Meet",
};

const initialMockInterviewForm = {
  role: "Frontend React Developer",
  experienceLevel: "Entry Level",
  interviewType: "MIXED" as MockInterviewType,
};

const demoAccounts: Array<{ role: UserRole; label: string; email: string; password: string }> = [
  { role: "JOB_SEEKER", label: "Job Seeker", email: "seeker@jobportal.com", password: "seeker123" },
  { role: "RECRUITER", label: "Recruiter", email: "recruiter@jobportal.com", password: "recruiter123" },
  { role: "ADMIN", label: "Administration", email: "admin@jobportal.com", password: "admin123" },
];

const roleLabels: Record<UserRole, string> = {
  JOB_SEEKER: "Job Seeker",
  RECRUITER: "Recruiter",
  ADMIN: "Administration",
};

const statusLabels: Record<ApplicationStatus, string> = {
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
};

const statusTone: Record<ApplicationStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20",
  ACCEPTED: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/20",
  REJECTED: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20",
};

const interviewTone: Record<InterviewStatus, string> = {
  AVAILABLE: "bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-500/20",
  SCHEDULED: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/20",
  RESCHEDULED: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20",
  COMPLETED: "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
  CANCELLED: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20",
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong";
}

function formatSalary(min?: number, max?: number) {
  if (!min && !max) return "Salary not disclosed";
  return `₹${Number(min).toLocaleString("en-IN")} - ₹${Number(max).toLocaleString("en-IN")}`;
}

function formatDuration(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = Math.max(0, totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function getSavedUser() {
  const savedUser = localStorage.getItem("jobPortalUser");
  if (!savedUser) {
    return null;
  }

  try {
    return JSON.parse(savedUser) as CurrentUser;
  } catch {
    localStorage.removeItem("jobPortalUser");
    return null;
  }
}

function HomePage() {
  const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem("jobPortalTheme") === "dark");
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(getSavedUser);
  const [loginForm, setLoginForm] = useState<LoginPayload>({
    email: demoAccounts[0].email,
    password: demoAccounts[0].password,
  });
  const [loginMessage, setLoginMessage] = useState("");
  const [otpEmail, setOtpEmail] = useState(demoAccounts[0].email);
  const [otpCode, setOtpCode] = useState("");
  const [otpMessage, setOtpMessage] = useState("");
  const [filters, setFilters] = useState(initialFilters);
  const [jobs, setJobs] = useState<Job[]>(demoJobs);
  const [selectedJobId, setSelectedJobId] = useState<number | undefined>(demoJobs[0]?.id);
  const [jobForm, setJobForm] = useState(initialJobForm);
  const [application, setApplication] = useState(initialApplication);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [testEligibility, setTestEligibility] = useState<Record<number, SkillTestEligibility>>({});
  const [activeTest, setActiveTest] = useState<StartSkillTestResponse | null>(null);
  const [testAnswers, setTestAnswers] = useState<Record<string, string>>({});
  const [proctorLogs, setProctorLogs] = useState<ProctoringLog[]>([]);
  const [testResult, setTestResult] = useState<SkillTestAttempt | null>(null);
  const [testReports, setTestReports] = useState<SkillTestReport[]>([]);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeAnalysis, setResumeAnalysis] = useState<ResumeAnalysis | null>(null);
  const [isAnalyzingResume, setIsAnalyzingResume] = useState(false);
  const [trustProfile, setTrustProfile] = useState<TrustProfile | null>(null);
  const [profileForm, setProfileForm] = useState<ProfileUpdatePayload>(initialProfileForm);
  const [verificationToken, setVerificationToken] = useState("");
  const [authenticityFile, setAuthenticityFile] = useState<File | null>(null);
  const [authenticityResult, setAuthenticityResult] = useState<ResumeAuthenticityCheck | null>(null);
  const [suspiciousProfiles, setSuspiciousProfiles] = useState<TrustProfile[]>([]);
  const [interviewForm, setInterviewForm] = useState<CreateInterviewSlotPayload>(initialInterviewForm);
  const [interviews, setInterviews] = useState<InterviewSlot[]>([]);
  const [availableSlots, setAvailableSlots] = useState<InterviewSlot[]>([]);
  const [selectedApplicationForSlots, setSelectedApplicationForSlots] = useState<number | null>(null);
  const [mockInterviewForm, setMockInterviewForm] = useState(initialMockInterviewForm);
  const [mockSession, setMockSession] = useState<MockInterviewSession | null>(null);
  const [mockAnswer, setMockAnswer] = useState("");
  const [mockQuestionIndex, setMockQuestionIndex] = useState(0);
  const [mockAnswerSeconds, setMockAnswerSeconds] = useState<number>(0);
  const [mockHistory, setMockHistory] = useState<MockInterviewSession[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([]);
  const [activeChatRoomId, setActiveChatRoomId] = useState<number | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatFile, setChatFile] = useState<File | null>(null);
  const [typingUser, setTypingUser] = useState("");
  const [onlineUsers, setOnlineUsers] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [webcamStream, setWebcamStream] = useState<MediaStream | null>(null);
  const [stats, setStats] = useState<PortalStats>({
    activeJobs: demoJobs.length,
    companies: 3,
    applications: 0,
    remoteJobs: 1,
  });
  const [apiStatus, setApiStatus] = useState("Connecting to backend...");
  const [message, setMessage] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const chatSocketRef = useRef<WebSocket | null>(null);
  const speechRecognitionRef = useRef<unknown>(null);

  const canPostJobs = currentUser?.role === "RECRUITER" || currentUser?.role === "ADMIN";
  const canApplyForJobs = currentUser?.role === "JOB_SEEKER" || currentUser?.role === "ADMIN";
  const canManageApplications = currentUser?.role === "RECRUITER" || currentUser?.role === "ADMIN";

  const selectedJob = useMemo(
    () => jobs.find((job) => job.id === selectedJobId) || jobs[0],
    [jobs, selectedJobId],
  );

  const uniqueValues = useMemo(() => ({
    locations: ["All", ...new Set(jobs.map((job) => job.location))],
    types: ["All", ...new Set(jobs.map((job) => job.type))],
    categories: ["All", ...new Set(jobs.map((job) => job.category))],
  }), [jobs]);

  const jobsById = useMemo(() => new Map(jobs.map((job) => [job.id, job])), [jobs]);
  const selectedEligibility = selectedJob ? testEligibility[selectedJob.id] : undefined;

  useEffect(() => {
    loadJobs();
    loadStats();
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadApplications(currentUser);
      loadTestReports(currentUser);
      loadChatRooms(currentUser.email);
      loadTrustProfile(currentUser.email);
      loadInterviews(currentUser);
      if (currentUser.role === "JOB_SEEKER" || currentUser.role === "ADMIN") {
        loadMockHistory(currentUser.email);
      }
      if (currentUser.role === "ADMIN") {
        loadSuspiciousProfiles();
      }
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    const wsUrl = `${API_ORIGIN.replace(/^http/, "ws")}/ws-chat?email=${encodeURIComponent(currentUser.email)}`;
    const socket = new WebSocket(wsUrl);
    chatSocketRef.current = socket;
    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === "MESSAGE") {
        const message = data.payload as ChatMessage;
        if (message.roomId === activeChatRoomId) {
          setChatMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message]);
        }
        loadChatRooms(currentUser.email);
      }
      if (data.type === "TYPING" && data.roomId === activeChatRoomId) {
        setTypingUser(data.senderEmail);
        window.setTimeout(() => setTypingUser(""), 1800);
      }
      if (data.type === "PRESENCE") {
        setOnlineUsers((current) => ({ ...current, [data.senderEmail]: Boolean(data.payload?.online) }));
      }
    };
    return () => socket.close();
  }, [currentUser, activeChatRoomId]);

  useEffect(() => {
    if (currentUser && selectedJob && canApplyForJobs) {
      loadEligibility(selectedJob.id, currentUser.email);
    }
  }, [currentUser, selectedJob?.id, canApplyForJobs]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
    localStorage.setItem("jobPortalTheme", isDarkMode ? "dark" : "light");
  }, [isDarkMode]);

  useEffect(() => {
    if (videoRef.current && webcamStream) {
      videoRef.current.srcObject = webcamStream;
    }
  }, [webcamStream, activeTest]);

  useEffect(() => {
    if (!activeTest) return;

    const blockActivity = (event: Event) => {
      event.preventDefault();
      appendProctorLog("COPY_PASTE_ATTEMPT", "Copy, paste, or context menu activity was blocked.");
    };
    const trackVisibility = () => {
      if (document.hidden) {
        appendProctorLog("TAB_SWITCH", "Candidate switched away from the test tab.");
      }
    };
    const trackFullscreen = () => {
      if (!document.fullscreenElement) {
        appendProctorLog("FULLSCREEN_EXIT", "Candidate exited full-screen mode.");
      }
    };

    document.addEventListener("copy", blockActivity);
    document.addEventListener("paste", blockActivity);
    document.addEventListener("cut", blockActivity);
    document.addEventListener("contextmenu", blockActivity);
    document.addEventListener("visibilitychange", trackVisibility);
    document.addEventListener("fullscreenchange", trackFullscreen);

    return () => {
      document.removeEventListener("copy", blockActivity);
      document.removeEventListener("paste", blockActivity);
      document.removeEventListener("cut", blockActivity);
      document.removeEventListener("contextmenu", blockActivity);
      document.removeEventListener("visibilitychange", trackVisibility);
      document.removeEventListener("fullscreenchange", trackFullscreen);
    };
  }, [activeTest]);

  useEffect(() => {
    if (!activeTest) return;

    const interval = window.setInterval(() => {
      const remaining = Math.max(0, Math.floor((new Date(activeTest.expiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0) {
        appendProctorLog("TIME_EXPIRED", "The skill test timer expired.");
        handleSubmitTest();
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [activeTest, testAnswers]);

  useEffect(() => {
    if (!activeTest || !webcamStream || !("FaceDetector" in window)) return;

    const detector = new (window as unknown as { FaceDetector: new () => { detect: (source: HTMLVideoElement) => Promise<unknown[]> } }).FaceDetector();
    const interval = window.setInterval(async () => {
      if (!videoRef.current) return;
      try {
        const faces = await detector.detect(videoRef.current);
        if (faces.length > 1) {
          appendProctorLog("MULTIPLE_FACE_WARNING", "Multiple faces detected during the proctored test.");
        }
      } catch {
        window.clearInterval(interval);
      }
    }, 5000);

    return () => window.clearInterval(interval);
  }, [activeTest, webcamStream]);

  useEffect(() => {
    if (!mockSession || mockSession.status === "COMPLETED") return;
    const interval = window.setInterval(() => setMockAnswerSeconds((current) => current + 1), 1000);
    return () => window.clearInterval(interval);
  }, [mockSession, mockQuestionIndex]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginMessage("");

    try {
      const user = await login(loginForm);
      setCurrentUser(user);
      localStorage.setItem("jobPortalUser", JSON.stringify(user));
      setApplication((current) => ({ ...current, candidateName: user.name, email: user.email }));
      setMessage(`Logged in as ${roleLabels[user.role]}.`);
      loadApplications(user);
    } catch (error) {
      setLoginMessage(getErrorMessage(error));
    }
  }

  async function handleRequestOtp() {
    setOtpMessage("");
    try {
      const response = await requestOtp(otpEmail);
      setOtpMessage(response);
    } catch (error) {
      setOtpMessage(getErrorMessage(error));
    }
  }

  async function handleVerifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOtpMessage("");
    try {
      const user = await verifyOtp(otpEmail, otpCode);
      setCurrentUser(user);
      localStorage.setItem("jobPortalUser", JSON.stringify(user));
      setApplication((current) => ({ ...current, candidateName: user.name, email: user.email }));
      setMessage(`Logged in with OTP as ${roleLabels[user.role]}.`);
    } catch (error) {
      setOtpMessage(getErrorMessage(error));
    }
  }

  function useDemoAccount(account: (typeof demoAccounts)[number]) {
    setLoginForm({ email: account.email, password: account.password });
  }

  function handleLogout() {
    setCurrentUser(null);
    localStorage.removeItem("jobPortalUser");
    setApplications([]);
    setTrustProfile(null);
    setSuspiciousProfiles([]);
    setInterviews([]);
    setAvailableSlots([]);
    setMockSession(null);
    setMockHistory([]);
    setMessage("");
  }

  async function loadJobs(nextFilters = filters) {
    try {
      const data = await getJobs(nextFilters);
      setJobs(data);
      setSelectedJobId(data[0]?.id);
      setApiStatus("Backend connected");
    } catch {
      setJobs(demoJobs);
      setSelectedJobId(demoJobs[0].id);
      setApiStatus("Demo mode: start Spring Boot backend for live data");
    }
  }

  async function loadStats() {
    try {
      setStats(await getStats());
    } catch {
      setStats({
        activeJobs: demoJobs.length,
        companies: 3,
        applications: 0,
        remoteJobs: 1,
      });
    }
  }

  async function loadApplications(user = currentUser) {
    if (!user) {
      setApplications([]);
      return;
    }

    try {
      if (user.role === "JOB_SEEKER") {
        setApplications(await getApplications({ seekerEmail: user.email }));
        return;
      }
      if (user.role === "RECRUITER") {
        setApplications(await getApplications({ recruiterEmail: user.email }));
        return;
      }
      setApplications(await getApplications());
    } catch {
      setApplications([]);
    }
  }

  async function loadEligibility(jobId: number, candidateEmail: string) {
    try {
      const eligibility = await getSkillTestEligibility(jobId, candidateEmail);
      setTestEligibility((current) => ({ ...current, [jobId]: eligibility }));
    } catch {
      setTestEligibility((current) => ({
        ...current,
        [jobId]: {
          eligible: false,
          status: null,
          score: 0,
          attemptCount: 0,
          maxAttempts: 3,
          latestAttemptId: null,
          message: "Start the backend to verify test eligibility.",
        },
      }));
    }
  }

  async function loadTestReports(user = currentUser) {
    if (!user || user.role === "JOB_SEEKER") return;
    try {
      setTestReports(await getRecruiterTestReports(user.email));
    } catch {
      setTestReports([]);
    }
  }

  async function loadTrustProfile(email = currentUser?.email) {
    if (!email) return;
    try {
      const profile = await getTrustProfile(email);
      setTrustProfile(profile);
      setProfileForm({
        phone: "",
        skills: [],
        education: "",
        experience: "",
        profilePhotoUrl: "",
      });
    } catch {
      setTrustProfile(null);
    }
  }

  async function loadSuspiciousProfiles() {
    try {
      setSuspiciousProfiles(await getSuspiciousProfiles());
    } catch {
      setSuspiciousProfiles([]);
    }
  }

  async function loadInterviews(user = currentUser) {
    if (!user) return;
    try {
      if (user.role === "JOB_SEEKER") {
        setInterviews(await getCandidateInterviews(user.email));
        return;
      }
      setInterviews(await getRecruiterInterviews(user.email));
    } catch {
      setInterviews([]);
    }
  }

  async function handleCreateInterviewSlot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentUser) return;
    try {
      const created = await createInterviewSlot({
        ...interviewForm,
        recruiterEmail: currentUser.email,
      });
      setInterviews((current) => [created, ...current]);
      setInterviewForm({ ...initialInterviewForm, recruiterEmail: currentUser.email, jobId: selectedJob?.id || jobs[0]?.id || 1 });
      setMessage("Interview slot created.");
    } catch (error) {
      setMessage(`Could not create interview slot: ${getErrorMessage(error)}`);
    }
  }

  async function handleLoadAvailableSlots(applicationId: number) {
    if (!currentUser) return;
    try {
      setSelectedApplicationForSlots(applicationId);
      setAvailableSlots(await getAvailableInterviewSlots(applicationId, currentUser.email));
    } catch (error) {
      setMessage(`Could not load slots: ${getErrorMessage(error)}`);
    }
  }

  async function handleBookInterview(slotId: number) {
    if (!currentUser || !selectedApplicationForSlots) return;
    try {
      const booked = await bookInterviewSlot(slotId, selectedApplicationForSlots, currentUser.email);
      setInterviews((current) => [booked, ...current.filter((item) => item.id !== booked.id)]);
      setAvailableSlots((current) => current.filter((slot) => slot.id !== slotId));
      setMessage("Interview booked. Confirmation emails were queued.");
    } catch (error) {
      setMessage(`Could not book interview: ${getErrorMessage(error)}`);
    }
  }

  async function handleInterviewStatus(slot: InterviewSlot, status: InterviewStatus) {
    try {
      const updated = status === "CANCELLED"
        ? await cancelInterview(slot.id)
        : await updateInterviewSlot(slot.id, { status });
      setInterviews((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setMessage(`Interview marked ${status.toLowerCase()}.`);
    } catch (error) {
      setMessage(`Could not update interview: ${getErrorMessage(error)}`);
    }
  }

  async function handleSaveInterviewNotes(slot: InterviewSlot, recruiterNotes: string) {
    try {
      const updated = await updateInterviewSlot(slot.id, { recruiterNotes });
      setInterviews((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setMessage("Interview notes saved.");
    } catch (error) {
      setMessage(`Could not save notes: ${getErrorMessage(error)}`);
    }
  }

  async function loadMockHistory(candidateEmail = currentUser?.email) {
    if (!candidateEmail) return;
    try {
      setMockHistory(await getMockInterviewHistory(candidateEmail));
    } catch {
      setMockHistory([]);
    }
  }

  async function handleStartMockInterview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentUser) return;
    try {
      const session = await startMockInterview({
        candidateEmail: currentUser.email,
        ...mockInterviewForm,
      });
      setMockSession(session);
      setMockQuestionIndex(0);
      setMockAnswer("");
      setMockAnswerSeconds(0);
      setMessage("Mock interview started.");
    } catch (error) {
      setMessage(`Could not start mock interview: ${getErrorMessage(error)}`);
    }
  }

  async function handleSubmitMockAnswer() {
    if (!mockSession || !mockAnswer.trim()) return;
    const question = mockSession.questions[mockQuestionIndex];
    try {
      const answer = await submitMockInterviewAnswer(mockSession.id, {
        questionIndex: mockQuestionIndex,
        question,
        answerText: mockAnswer,
        answerSeconds: mockAnswerSeconds,
      });
      setMockSession((current) => current ? { ...current, answers: [...current.answers.filter((item) => item.questionIndex !== answer.questionIndex), answer] } : current);
      setMockAnswer("");
      setMockAnswerSeconds(0);
      if (mockQuestionIndex < mockSession.questions.length - 1) {
        setMockQuestionIndex((current) => current + 1);
      }
      setMessage(`Answer scored ${answer.totalScore}%.`);
    } catch (error) {
      setMessage(`Could not evaluate answer: ${getErrorMessage(error)}`);
    }
  }

  async function handleCompleteMockInterview() {
    if (!mockSession) return;
    try {
      const completed = await completeMockInterview(mockSession.id);
      setMockSession(completed);
      await loadMockHistory();
      setMessage(`Mock interview completed. Overall score: ${completed.overallScore}%.`);
    } catch (error) {
      setMessage(`Could not complete mock interview: ${getErrorMessage(error)}`);
    }
  }

  function handleVoiceInput() {
    const SpeechRecognition = (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition
      || (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMessage("Voice input is not supported in this browser. Use Chrome or type your answer.");
      return;
    }
    const recognition = new SpeechRecognition();
    speechRecognitionRef.current = recognition;
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0]?.transcript || "").join(" ");
      setMockAnswer(transcript);
    };
    recognition.onend = () => setIsListening(false);
    setIsListening(true);
    recognition.start();
  }

  async function handleSendVerification() {
    if (!currentUser) return;
    try {
      setMessage(await sendVerificationEmail(currentUser.email));
    } catch (error) {
      setMessage(`Could not send verification email: ${getErrorMessage(error)}`);
    }
  }

  async function handleVerifyEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      setMessage(await verifyEmailToken(verificationToken));
      setVerificationToken("");
      await loadTrustProfile();
    } catch (error) {
      setMessage(`Could not verify email: ${getErrorMessage(error)}`);
    }
  }

  async function handleUpdateProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentUser) return;
    try {
      const profile = await updateTrustProfile(currentUser.email, profileForm);
      setTrustProfile(profile);
      setMessage("Trust profile updated.");
    } catch (error) {
      setMessage(`Could not update trust profile: ${getErrorMessage(error)}`);
    }
  }

  async function handleAuthenticityCheck(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentUser || !authenticityFile) {
      setMessage("Choose a resume file to verify authenticity.");
      return;
    }
    try {
      const result = await analyzeResumeAuthenticity(currentUser.email, authenticityFile);
      setAuthenticityResult(result);
      await loadTrustProfile();
      if (currentUser.role === "ADMIN") {
        await loadSuspiciousProfiles();
      }
      setMessage(`Resume authenticity score: ${result.authenticityScore}%.`);
    } catch (error) {
      setMessage(`Could not verify resume: ${getErrorMessage(error)}`);
    }
  }

  async function loadChatRooms(userEmail = currentUser?.email) {
    if (!userEmail) return;
    try {
      const rooms = await getChatRooms(userEmail);
      setChatRooms(rooms);
      if (!activeChatRoomId && rooms.length > 0) {
        setActiveChatRoomId(rooms[0].id);
        loadChatMessages(rooms[0].id);
      }
    } catch {
      setChatRooms([]);
    }
  }

  async function loadChatMessages(roomId: number) {
    if (!currentUser) return;
    try {
      setChatMessages(await getChatMessages(roomId, currentUser.email));
    } catch {
      setChatMessages([]);
    }
  }

  async function handleOpenChat(room: ChatRoom) {
    setActiveChatRoomId(room.id);
    await loadChatMessages(room.id);
  }

  async function handleCreateChat(applicationId: number) {
    try {
      const room = await createChatRoomFromApplication(applicationId);
      await loadChatRooms();
      await handleOpenChat(room);
      setMessage("Chat room opened.");
    } catch (error) {
      setMessage(`Could not open chat: ${getErrorMessage(error)}`);
    }
  }

  function notifyTyping(room: ChatRoom) {
    const recipientEmail = room.recruiterEmail === currentUser?.email ? room.jobSeekerEmail : room.recruiterEmail;
    chatSocketRef.current?.send(JSON.stringify({
      type: "TYPING",
      roomId: room.id,
      senderEmail: currentUser?.email,
      recipientEmail,
      payload: null,
    }));
  }

  async function handleSendChat(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const room = chatRooms.find((item) => item.id === activeChatRoomId);
    if (!room || !currentUser) return;
    try {
      if (chatInput.trim()) {
        const sent = await sendChatMessage(room.id, currentUser.email, chatInput);
        setChatMessages((current) => current.some((item) => item.id === sent.id) ? current : [...current, sent]);
        setChatInput("");
      }
      if (chatFile) {
        const sentFile = await uploadChatFile(room.id, currentUser.email, chatFile);
        setChatMessages((current) => current.some((item) => item.id === sentFile.id) ? current : [...current, sentFile]);
        setChatFile(null);
      }
      loadChatRooms();
    } catch (error) {
      setMessage(`Could not send message: ${getErrorMessage(error)}`);
    }
  }

  function appendProctorLog(eventType: ProctoringLog["eventType"], messageText: string) {
    const log = { eventType, message: messageText };
    setProctorLogs((current) => [...current, log]);
    if (activeTest) {
      logProctoringEvent(activeTest.attemptId, log).catch(() => undefined);
    }
  }

  async function handleStartTest() {
    if (!selectedJob || !currentUser) return;

    try {
      const test = await startSkillTest(selectedJob.id, currentUser.email);
      setActiveTest(test);
      setTestAnswers({});
      setProctorLogs([]);
      setTestResult(null);
      setSecondsLeft(test.timeLimitMinutes * 60);
      document.documentElement.requestFullscreen?.().catch(() => undefined);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        setWebcamStream(stream);
        const log = { eventType: "WEBCAM_STARTED" as const, message: "Webcam permission granted for proctored test." };
        setProctorLogs((current) => [...current, log]);
        logProctoringEvent(test.attemptId, log).catch(() => undefined);
      } catch {
        const log = { eventType: "WEBCAM_BLOCKED" as const, message: "Webcam permission was blocked or unavailable." };
        setProctorLogs((current) => [...current, log]);
        logProctoringEvent(test.attemptId, log).catch(() => undefined);
      }
    } catch (error) {
      setMessage(`Could not start eligibility test: ${getErrorMessage(error)}`);
    }
  }

  async function handleSubmitTest() {
    if (!activeTest) return;

    try {
      const answers = Object.entries(testAnswers).map(([questionId, answer]) => ({ questionId, answer }));
      const result = await submitSkillTest(activeTest.attemptId, answers, proctorLogs);
      setTestResult(result);
      stopProctoring();
      if (currentUser) {
        await loadEligibility(result.jobId, currentUser.email);
      }
      setMessage(result.status === "PASSED" ? "Eligibility test passed. Apply Now is unlocked." : "Eligibility test failed. Review retry rules and try again if attempts remain.");
    } catch (error) {
      setMessage(`Could not submit test: ${getErrorMessage(error)}`);
    }
  }

  function stopProctoring() {
    webcamStream?.getTracks().forEach((track) => track.stop());
    setWebcamStream(null);
    setActiveTest(null);
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => undefined);
    }
  }

  function updateFilter(key: keyof JobFilters, value: string) {
    const next = { ...filters, [key]: value };
    setFilters(next);
    loadJobs(next);
  }

  async function handleCreateJob(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentUser) return;

    const payload: CreateJobPayload = {
      ...jobForm,
      salaryMin: Number(jobForm.salaryMin),
      salaryMax: Number(jobForm.salaryMax),
      recruiterEmail: currentUser.email,
      skills: jobForm.skills.split(",").map((skill) => skill.trim()).filter(Boolean),
    };

    try {
      const created = await createJob(payload);
      setJobs((current) => [created, ...current]);
      setSelectedJobId(created.id);
      setJobForm(initialJobForm);
      setMessage("Job posted successfully.");
      loadStats();
    } catch (error) {
      setMessage(`Could not post job: ${getErrorMessage(error)}`);
    }
  }

  async function handleApply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedJob || !currentUser) return;
    if (!selectedEligibility?.eligible) {
      setMessage("Pass the proctored eligibility test before submitting your application.");
      return;
    }

    try {
      const payload: CreateApplicationPayload = {
        ...application,
        candidateName: application.candidateName || currentUser.name,
        email: application.email || currentUser.email,
        jobId: selectedJob.id,
        testAttemptId: selectedEligibility.latestAttemptId || undefined,
        testScore: selectedEligibility.score,
      };
      const created = await applyForJob(payload);
      setApplication({ ...initialApplication, candidateName: currentUser.name, email: currentUser.email });
      setApplications((current) => [created, ...current]);
      setMessage(`Application submitted for ${selectedJob.title}.`);
      loadStats();
      loadApplications();
    } catch (error) {
      setMessage(`Could not submit application: ${getErrorMessage(error)}`);
    }
  }

  async function handleStatusChange(id: number, status: ApplicationStatus) {
    try {
      const updated = await updateApplicationStatus(id, status);
      setApplications((current) => current.map((item) => (item.id === id ? updated : item)));
      if (status === "ACCEPTED") {
        await handleCreateChat(id);
      }
      setMessage(
        status === "PENDING"
          ? "Application status updated to pending."
          : `Application ${status.toLowerCase()} and email notification queued.`,
      );
    } catch (error) {
      setMessage(`Could not update status: ${getErrorMessage(error)}`);
    }
  }

  async function handleDeleteApplication(id: number) {
    try {
      await deleteApplication(id);
      setApplications((current) => current.filter((item) => item.id !== id));
      setMessage("Application deleted.");
      loadStats();
    } catch (error) {
      setMessage(`Could not delete application: ${getErrorMessage(error)}`);
    }
  }

  async function handleResumeAnalyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resumeFile || !currentUser) {
      setMessage("Choose a PDF, DOCX, or TXT resume first.");
      return;
    }

    try {
      setIsAnalyzingResume(true);
      const analysis = await analyzeResume(resumeFile, currentUser.email, selectedJob?.id);
      setResumeAnalysis(analysis);
      setMessage(`Resume analyzed. ATS score: ${analysis.atsScore}%.`);
    } catch (error) {
      setMessage(`Could not analyze resume: ${getErrorMessage(error)}`);
    } finally {
      setIsAnalyzingResume(false);
    }
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen overflow-hidden bg-[#f8fff7] text-slate-950 transition-colors dark:bg-slate-950 dark:text-slate-50">
        <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(163,246,160,0.55),transparent_34rem),radial-gradient(circle_at_90%_20%,rgba(27,199,30,0.18),transparent_28rem)]" />
        <div className="relative mx-auto grid min-h-screen max-w-7xl items-center gap-10 px-4 py-10 md:px-8 lg:grid-cols-[1fr_440px]">
          <section className="animate-soft-rise">
            <div className="mb-6 grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-[#1bc71e] to-[#127917] text-white shadow-2xl shadow-emerald-700/25">
              <IconUserShield size={30} />
            </div>
            <p className="text-sm font-black uppercase tracking-[0.24em] text-[#127917] dark:text-[#a3f6a0]">Premium job portal platform</p>
            <h1 className="mt-4 max-w-3xl text-5xl font-black leading-[0.98] tracking-tight text-[#062d0a] dark:text-white md:text-7xl">
              Hire smarter. Apply with confidence.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-slate-600 dark:text-slate-300 md:text-lg">
              A polished React and Spring Boot hiring workspace with role dashboards, proctored skill tests, application tracking, and recruiter decision flows.
            </p>
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {demoAccounts.map((account) => (
                <button
                  key={account.role}
                  className="premium-card rounded-2xl border border-emerald-950/10 bg-white/80 p-4 text-left shadow-xl shadow-emerald-950/5 backdrop-blur transition hover:-translate-y-1 hover:border-[#6aee68] hover:shadow-2xl hover:shadow-emerald-700/10 dark:border-emerald-400/10 dark:bg-slate-900/80 dark:hover:border-[#6aee68]"
                  onClick={() => useDemoAccount(account)}
                >
                  <div className="font-black">{account.label}</div>
                  <div className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">{account.email}</div>
                </button>
              ))}
            </div>
            <div className="mt-8 grid gap-3 text-sm font-bold text-slate-600 dark:text-slate-300 sm:grid-cols-3">
              <span className="rounded-full bg-[#eafde8] px-4 py-2 text-[#127917] dark:bg-emerald-500/10 dark:text-[#a3f6a0]">Skill tested applicants</span>
              <span className="rounded-full bg-white/80 px-4 py-2 shadow-sm dark:bg-slate-900">Recruiter workflow</span>
              <span className="rounded-full bg-white/80 px-4 py-2 shadow-sm dark:bg-slate-900">Admin ready</span>
            </div>
          </section>

          <section className="animate-soft-rise premium-card rounded-[2rem] border border-emerald-950/10 bg-white/90 p-6 shadow-2xl shadow-emerald-950/10 backdrop-blur dark:border-emerald-400/10 dark:bg-slate-900/90">
            <div className="mb-5 flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#eafde8] text-[#127917] dark:bg-emerald-500/10 dark:text-[#a3f6a0]">
                <IconLock size={22} />
              </div>
              <div>
                <h2 className="text-3xl font-black tracking-tight">Welcome back</h2>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Choose a demo role and enter the dashboard.</p>
              </div>
            </div>

            <form className="grid gap-4" onSubmit={handleLogin}>
              <Input
                required
                type="email"
                placeholder="Email"
                value={loginForm.email}
                onChange={(value) => setLoginForm({ ...loginForm, email: value })}
              />
              <Input
                required
                type="password"
                placeholder="Password"
                value={loginForm.password}
                onChange={(value) => setLoginForm({ ...loginForm, password: value })}
              />
              {loginMessage && (
                <p className="rounded-md bg-rose-50 px-3 py-2 text-sm font-bold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                  {loginMessage}
                </p>
              )}
              <button className="h-12 rounded-2xl bg-gradient-to-r from-[#1bc71e] to-[#127917] text-sm font-black text-white shadow-lg shadow-emerald-700/20 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-emerald-700/30">
                Login to Dashboard
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs font-black uppercase tracking-[0.2em] text-slate-400">
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" /> OTP Login <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            </div>

            <form className="grid gap-3" onSubmit={handleVerifyOtp}>
              <Input type="email" placeholder="Email for OTP" value={otpEmail} onChange={setOtpEmail} />
              <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                <Input placeholder="6-digit OTP" value={otpCode} onChange={setOtpCode} maxLength={6} />
                <button
                  type="button"
                  className="h-11 rounded-2xl border border-emerald-950/10 px-4 text-sm font-black text-[#127917] transition hover:bg-[#eafde8] dark:border-emerald-400/10 dark:text-[#a3f6a0] dark:hover:bg-emerald-500/10"
                  onClick={handleRequestOtp}
                >
                  Send OTP
                </button>
              </div>
              {otpMessage && <p className="rounded-md bg-[#eafde8] px-3 py-2 text-xs font-bold text-[#127917] dark:bg-emerald-500/10 dark:text-[#a3f6a0]">{otpMessage}</p>}
              <button className="h-11 rounded-2xl border border-emerald-950/10 bg-white text-sm font-black text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-[#6aee68] hover:text-[#127917] dark:border-emerald-400/10 dark:bg-slate-950 dark:text-slate-300">
                Verify OTP Login
              </button>
            </form>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fff7] text-slate-950 transition-colors dark:bg-slate-950 dark:text-slate-50">
      <Header isDarkMode={isDarkMode} onToggleTheme={() => setIsDarkMode((current) => !current)} user={currentUser} onLogout={handleLogout} />

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 md:px-8 lg:grid-cols-[260px_1fr]">
        <aside className="hidden h-fit rounded-[1.5rem] border border-emerald-950/10 bg-white/85 p-4 shadow-xl shadow-emerald-950/5 backdrop-blur dark:border-emerald-400/10 dark:bg-slate-900/85 lg:sticky lg:top-24 lg:block">
          <div className="rounded-2xl bg-gradient-to-br from-[#062d0a] to-[#127917] p-4 text-white shadow-lg shadow-emerald-950/20">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#a3f6a0]">Workspace</p>
            <h2 className="mt-2 text-xl font-black">{roleLabels[currentUser.role]}</h2>
            <p className="mt-1 text-sm text-emerald-50/80">{currentUser.email}</p>
          </div>
          <nav className="mt-4 grid gap-2 text-sm font-black text-slate-600 dark:text-slate-300">
            <a className="rounded-2xl bg-[#eafde8] px-4 py-3 text-[#127917] transition hover:bg-[#cefbcc] dark:bg-emerald-500/10 dark:text-[#a3f6a0]" href="#jobs">Jobs & Details</a>
            <a className="rounded-2xl px-4 py-3 transition hover:bg-[#eafde8] hover:text-[#127917] dark:hover:bg-emerald-500/10 dark:hover:text-[#a3f6a0]" href="#trust">Trust Center</a>
            <a className="rounded-2xl px-4 py-3 transition hover:bg-[#eafde8] hover:text-[#127917] dark:hover:bg-emerald-500/10 dark:hover:text-[#a3f6a0]" href="#interviews">Interviews</a>
            {canApplyForJobs && <a className="rounded-2xl px-4 py-3 transition hover:bg-[#eafde8] hover:text-[#127917] dark:hover:bg-emerald-500/10 dark:hover:text-[#a3f6a0]" href="#mock-interview">AI Mock Interview</a>}
            {canApplyForJobs && <a className="rounded-2xl px-4 py-3 transition hover:bg-[#eafde8] hover:text-[#127917] dark:hover:bg-emerald-500/10 dark:hover:text-[#a3f6a0]" href="#my-applications">Application Status</a>}
            {canPostJobs && <a className="rounded-2xl px-4 py-3 transition hover:bg-[#eafde8] hover:text-[#127917] dark:hover:bg-emerald-500/10 dark:hover:text-[#a3f6a0]" href="#post-job">Recruiter Tools</a>}
            {canManageApplications && <a className="rounded-2xl px-4 py-3 transition hover:bg-[#eafde8] hover:text-[#127917] dark:hover:bg-emerald-500/10 dark:hover:text-[#a3f6a0]" href="#reports">Test Reports</a>}
            <a className="rounded-2xl px-4 py-3 transition hover:bg-[#eafde8] hover:text-[#127917] dark:hover:bg-emerald-500/10 dark:hover:text-[#a3f6a0]" href="#about">Platform</a>
          </nav>
          <div className="mt-4 rounded-2xl border border-emerald-950/10 bg-[#f4fff3] p-4 text-sm font-semibold text-slate-600 dark:border-emerald-400/10 dark:bg-slate-950 dark:text-slate-300">
            <div className="font-black text-[#127917] dark:text-[#a3f6a0]">System status</div>
            <p className="mt-1">{apiStatus}</p>
          </div>
        </aside>

      <main className="min-w-0">
        <section className="overflow-hidden rounded-[2rem] border border-emerald-950/10 bg-white/90 shadow-2xl shadow-emerald-950/8 backdrop-blur transition-colors dark:border-emerald-400/10 dark:bg-slate-900/90">
          <div className="grid gap-8 p-5 md:p-8 lg:grid-cols-[1.05fr_0.95fr] lg:p-10">
            <div className="flex flex-col justify-center">
              <p className="mb-3 text-sm font-black uppercase tracking-[0.22em] text-[#127917] dark:text-[#a3f6a0]">Premium hiring command center</p>
              <h1 className="max-w-3xl text-4xl font-black leading-[1.02] tracking-tight text-[#062d0a] dark:text-white md:text-6xl">
                Hire, test, apply, and track in one polished portal.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-8 text-slate-600 dark:text-slate-300 md:text-lg">
                Role-based dashboards, proctored assessments, recruiter review tools, and beautiful application status tracking built for real-world placement workflows.
              </p>
              <p className="mt-4 w-fit rounded-full bg-[#eafde8] px-4 py-2 text-sm font-black text-[#127917] ring-1 ring-[#cefbcc] dark:bg-emerald-500/10 dark:text-[#a3f6a0] dark:ring-emerald-400/10">
                Signed in as {roleLabels[currentUser.role]}
              </p>

              <div className="mt-7 grid gap-3 rounded-3xl border border-emerald-950/10 bg-[#f4fff3] p-2 shadow-inner dark:border-emerald-400/10 dark:bg-slate-950 md:grid-cols-[1fr_auto]">
                <label className="flex items-center gap-2 rounded-2xl bg-white px-4 shadow-sm ring-1 ring-emerald-950/10 dark:bg-slate-900 dark:ring-emerald-400/10">
                  <IconSearch className="text-slate-400 dark:text-slate-500" size={20} />
                  <input
                    className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-slate-400 dark:text-slate-100"
                    placeholder="Search by title, company, or skill"
                    value={filters.keyword}
                    onChange={(event) => updateFilter("keyword", event.target.value)}
                  />
                </label>
                <a className="grid h-12 place-items-center rounded-2xl bg-gradient-to-r from-[#1bc71e] to-[#127917] px-6 text-sm font-black text-white shadow-lg shadow-emerald-700/20 transition hover:-translate-y-0.5 hover:shadow-xl" href="#jobs">
                  Browse Jobs
                </a>
              </div>
              <p className="mt-3 text-sm font-bold text-slate-500 dark:text-slate-400">{apiStatus}</p>
            </div>

            <div className="grid content-start gap-4 sm:grid-cols-2">
              <Stat icon={<IconBriefcase size={24} />} label="Active jobs" value={stats.activeJobs} />
              <Stat icon={<IconBuildingSkyscraper size={24} />} label="Companies" value={stats.companies} />
              <Stat icon={<IconUsers size={24} />} label="Applications" value={stats.applications} />
              <Stat icon={<IconMapPin size={24} />} label="Remote jobs" value={stats.remoteJobs} />
            </div>
          </div>
        </section>

        <section id="trust" className="mt-6 rounded-[2rem] border border-emerald-950/10 bg-white/90 shadow-xl shadow-emerald-950/5 backdrop-blur dark:border-emerald-400/10 dark:bg-slate-900/90">
          <div className="grid gap-6 p-5 md:p-8 xl:grid-cols-[360px_1fr]">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-[#127917] dark:text-[#a3f6a0]">Trust and verification</p>
              <h2 className="mt-1 text-3xl font-black tracking-tight">Profile Trust Center</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
                Verify email ownership, strengthen profile completeness, check resume authenticity, and surface trusted candidates or recruiters.
              </p>

              <div className="mt-5 rounded-[1.5rem] border border-emerald-950/10 bg-[#f4fff3] p-5 dark:border-emerald-400/10 dark:bg-slate-950">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-black">Trust Badge</div>
                    <div className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">{trustProfile?.email || currentUser.email}</div>
                  </div>
                  <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black ring-1 ${trustProfile?.verifiedBadge ? "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/20" : "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20"}`}>
                    {trustProfile?.verifiedBadge ? <IconCircleCheck size={14} /> : <IconAlertTriangle size={14} />}
                    {trustProfile?.verifiedBadge ? "Verified" : "Needs Review"}
                  </span>
                </div>
                <div className="mt-5">
                  <div className="mb-2 flex justify-between text-xs font-black uppercase text-slate-500">
                    <span>Profile completeness</span>
                    <span>{trustProfile?.profileCompleteness ?? 0}%</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-white ring-1 ring-emerald-950/10 dark:bg-slate-900 dark:ring-emerald-400/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#1bc71e] to-[#127917] transition-all"
                      style={{ width: `${trustProfile?.profileCompleteness ?? 0}%` }}
                    />
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-center">
                  <div className="rounded-2xl bg-white p-3 ring-1 ring-emerald-950/10 dark:bg-slate-900 dark:ring-emerald-400/10">
                    <div className="text-2xl font-black">{trustProfile?.resumeAuthenticityScore ?? 0}%</div>
                    <div className="text-xs font-bold text-slate-500">Resume score</div>
                  </div>
                  <div className="rounded-2xl bg-white p-3 ring-1 ring-emerald-950/10 dark:bg-slate-900 dark:ring-emerald-400/10">
                    <div className="text-2xl font-black">{trustProfile?.emailVerified ? "Yes" : "No"}</div>
                    <div className="text-xs font-bold text-slate-500">Email verified</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-[1.5rem] border border-emerald-950/10 bg-[#f4fff3] p-5 dark:border-emerald-400/10 dark:bg-slate-950">
                <h3 className="font-black">Email Verification</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">Send a secure token, paste it here, and mark the account as verified after expiry and reuse checks pass.</p>
                <div className="mt-4 grid gap-3">
                  <button
                    className="h-11 rounded-2xl bg-gradient-to-r from-[#1bc71e] to-[#127917] text-sm font-black text-white shadow-lg shadow-emerald-700/20 transition hover:-translate-y-0.5"
                    onClick={handleSendVerification}
                    disabled={trustProfile?.emailVerified}
                  >
                    {trustProfile?.emailVerified ? "Email Verified" : "Send Verification Email"}
                  </button>
                  <form className="grid gap-2 sm:grid-cols-[1fr_auto]" onSubmit={handleVerifyEmail}>
                    <Input placeholder="Verification token" value={verificationToken} onChange={setVerificationToken} />
                    <button className="h-11 rounded-2xl border border-emerald-950/10 px-4 text-sm font-black text-[#127917] transition hover:bg-[#eafde8] dark:border-emerald-400/10 dark:text-[#a3f6a0] dark:hover:bg-emerald-500/10">
                      Verify
                    </button>
                  </form>
                </div>
              </div>

              <form className="rounded-[1.5rem] border border-emerald-950/10 bg-white p-5 shadow-sm dark:border-emerald-400/10 dark:bg-slate-950" onSubmit={handleUpdateProfile}>
                <h3 className="font-black">Profile Completeness</h3>
                <div className="mt-4 grid gap-3">
                  <Input placeholder="Phone number" value={profileForm.phone} onChange={(value) => setProfileForm({ ...profileForm, phone: value })} />
                  <Input placeholder="Skills comma separated" value={profileForm.skills.join(", ")} onChange={(value) => setProfileForm({ ...profileForm, skills: value.split(",").map((skill) => skill.trim()).filter(Boolean) })} />
                  <Input placeholder="Education" value={profileForm.education} onChange={(value) => setProfileForm({ ...profileForm, education: value })} />
                  <Input placeholder="Experience" value={profileForm.experience} onChange={(value) => setProfileForm({ ...profileForm, experience: value })} />
                  <Input placeholder="Profile photo URL" value={profileForm.profilePhotoUrl} onChange={(value) => setProfileForm({ ...profileForm, profilePhotoUrl: value })} />
                  <button className="h-11 rounded-2xl bg-gradient-to-r from-[#1bc71e] to-[#127917] text-sm font-black text-white shadow-lg shadow-emerald-700/20 transition hover:-translate-y-0.5">
                    Save Trust Profile
                  </button>
                </div>
              </form>

              <form className="rounded-[1.5rem] border border-emerald-950/10 bg-white p-5 shadow-sm dark:border-emerald-400/10 dark:bg-slate-950" onSubmit={handleAuthenticityCheck}>
                <h3 className="font-black">Resume Authenticity Check</h3>
                <label className="mt-4 grid min-h-28 place-items-center rounded-2xl border border-dashed border-[#6aee68] bg-[#f4fff3] p-4 text-center dark:border-emerald-500/40 dark:bg-slate-900">
                  <IconFileText className="text-[#127917] dark:text-[#a3f6a0]" size={30} />
                  <span className="mt-2 text-sm font-black">{authenticityFile?.name || "Choose resume PDF/DOCX/TXT"}</span>
                  <input className="sr-only" type="file" accept=".pdf,.docx,.txt" onChange={(event) => setAuthenticityFile(event.target.files?.[0] || null)} />
                </label>
                <button className="mt-3 h-11 w-full rounded-2xl bg-gradient-to-r from-[#1bc71e] to-[#127917] text-sm font-black text-white shadow-lg shadow-emerald-700/20 transition hover:-translate-y-0.5">
                  Verify Resume
                </button>
                {authenticityResult && (
                  <div className="mt-4 rounded-2xl bg-[#f4fff3] p-4 text-sm dark:bg-slate-900">
                    <div className="font-black">Authenticity score: {authenticityResult.authenticityScore}%</div>
                    <div className="mt-2 grid gap-1 text-slate-600 dark:text-slate-300">
                      {authenticityResult.flags.length === 0 ? <span>No suspicious flags found.</span> : authenticityResult.flags.map((flag) => <span key={flag}>- {flag}</span>)}
                    </div>
                  </div>
                )}
              </form>

              <div className="rounded-[1.5rem] border border-emerald-950/10 bg-[#f4fff3] p-5 dark:border-emerald-400/10 dark:bg-slate-950">
                <h3 className="font-black">Trust Suggestions</h3>
                <div className="mt-3 grid gap-2">
                  {(trustProfile?.suggestions.length ? trustProfile.suggestions : ["Your trust profile is looking strong."]).map((suggestion) => (
                    <div key={suggestion} className="rounded-2xl bg-white p-3 text-sm font-semibold text-slate-700 ring-1 ring-emerald-950/10 dark:bg-slate-900 dark:text-slate-300 dark:ring-emerald-400/10">
                      {suggestion}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {currentUser.role === "ADMIN" && (
            <div className="border-t border-emerald-950/10 p-5 dark:border-emerald-400/10 md:p-8">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-xl font-black">Admin Suspicious Profile Dashboard</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300">Profiles are flagged when resume authenticity or identity consistency checks look risky.</p>
                </div>
                <button className="rounded-2xl border border-emerald-950/10 px-4 py-2 text-sm font-black text-[#127917] transition hover:bg-[#eafde8] dark:border-emerald-400/10 dark:text-[#a3f6a0]" onClick={loadSuspiciousProfiles}>
                  Refresh Flags
                </button>
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                {suspiciousProfiles.map((profile) => (
                  <article key={profile.userId} className="rounded-[1.5rem] border border-rose-200 bg-rose-50 p-4 text-sm dark:border-rose-500/20 dark:bg-rose-500/10">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-black text-slate-950 dark:text-white">{profile.name}</div>
                        <div className="font-semibold text-slate-600 dark:text-slate-300">{profile.email}</div>
                      </div>
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-rose-700 ring-1 ring-rose-200 dark:bg-slate-950 dark:text-rose-300 dark:ring-rose-500/20">{profile.resumeAuthenticityScore}% trust</span>
                    </div>
                    <div className="mt-3 grid gap-1 font-semibold text-rose-700 dark:text-rose-300">
                      {profile.flags.map((flag) => <span key={flag}>- {flag}</span>)}
                    </div>
                  </article>
                ))}
                {suspiciousProfiles.length === 0 && (
                  <div className="rounded-[1.5rem] border border-dashed border-[#6aee68] bg-[#f4fff3] p-6 text-center text-sm font-semibold text-slate-500 dark:border-emerald-500/40 dark:bg-slate-950 dark:text-slate-400 lg:col-span-2">
                    No suspicious profiles found.
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {canApplyForJobs && (
        <section id="resume-analyzer" className="mt-6 rounded-[2rem] border border-emerald-950/10 bg-white/90 shadow-xl shadow-emerald-950/5 backdrop-blur dark:border-emerald-400/10 dark:bg-slate-900/90">
          <div className="grid gap-6 p-5 md:p-8 xl:grid-cols-[360px_1fr]">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-[#127917] dark:text-[#a3f6a0]">AI resume analyzer</p>
              <h2 className="mt-1 text-3xl font-black tracking-tight">ATS score and job matches</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
                Upload a resume to extract skills, calculate an ATS score against the selected job, and discover the best matching jobs in the portal.
              </p>

              <form className="mt-5 grid gap-3" onSubmit={handleResumeAnalyze}>
                <label className="grid min-h-36 place-items-center rounded-[1.5rem] border border-dashed border-[#6aee68] bg-[#f4fff3] p-4 text-center transition hover:bg-[#eafde8] dark:border-emerald-500/40 dark:bg-slate-950 dark:hover:bg-emerald-500/10">
                  <IconFileText className="text-[#127917] dark:text-[#a3f6a0]" size={34} />
                  <span className="mt-2 text-sm font-black">{resumeFile?.name || "Drop or choose PDF/DOCX/TXT resume"}</span>
                  <span className="mt-1 text-xs font-semibold text-slate-500">Max 5 MB</span>
                  <input
                    className="sr-only"
                    type="file"
                    accept=".pdf,.docx,.txt"
                    onChange={(event) => setResumeFile(event.target.files?.[0] || null)}
                  />
                </label>

                <button
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#1bc71e] to-[#127917] text-sm font-black text-white shadow-lg shadow-emerald-700/20 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-400 disabled:shadow-none"
                  disabled={isAnalyzingResume}
                >
                  <IconSparkles size={18} /> {isAnalyzingResume ? "Analyzing resume..." : "Analyze Resume"}
                </button>
              </form>
            </div>

            <div className="grid gap-4">
              {resumeAnalysis ? (
                <>
                  <div className="grid gap-4 md:grid-cols-[220px_1fr]">
                    <div className="rounded-[1.5rem] bg-gradient-to-br from-[#062d0a] to-[#127917] p-5 text-white shadow-xl shadow-emerald-950/20">
                      <div className="text-sm font-bold text-[#a3f6a0]">ATS Score</div>
                      <div className="mt-3 text-6xl font-black">{resumeAnalysis.atsScore}%</div>
                      <div className="mt-2 text-sm text-emerald-50/80">{resumeAnalysis.fileName}</div>
                    </div>
                    <div className="grid gap-3 rounded-[1.5rem] border border-emerald-950/10 bg-[#f4fff3] p-5 dark:border-emerald-400/10 dark:bg-slate-950">
                      <div>
                        <h3 className="font-black">Extracted Skills</h3>
                        <SkillPills skills={resumeAnalysis.extractedSkills} emptyText="No skills detected yet." />
                      </div>
                      <div>
                        <h3 className="font-black">Missing Skills</h3>
                        <SkillPills skills={resumeAnalysis.missingSkills} emptyText="No critical missing skills for the selected job." tone="missing" />
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[1.5rem] border border-emerald-950/10 bg-white p-5 shadow-sm dark:border-emerald-400/10 dark:bg-slate-950">
                    <h3 className="font-black">Resume Improvement Suggestions</h3>
                    <div className="mt-3 grid gap-2">
                      {resumeAnalysis.suggestions.map((suggestion) => (
                        <div key={suggestion} className="flex gap-2 rounded-2xl bg-[#f4fff3] p-3 text-sm font-semibold text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                          <IconSparkles className="shrink-0 text-[#127917] dark:text-[#a3f6a0]" size={18} />
                          {suggestion}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-3">
                    <h3 className="text-xl font-black tracking-tight">Recommended Jobs</h3>
                    {resumeAnalysis.recommendedJobs.map((match) => (
                      <article key={match.jobId} className="premium-card rounded-[1.5rem] border border-emerald-950/10 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-xl dark:border-emerald-400/10 dark:bg-slate-950">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h4 className="text-lg font-black">{match.title}</h4>
                            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{match.company} - {match.location}</p>
                          </div>
                          <span className="rounded-full bg-[#eafde8] px-3 py-1 text-sm font-black text-[#127917] ring-1 ring-[#cefbcc] dark:bg-emerald-500/10 dark:text-[#a3f6a0] dark:ring-emerald-400/10">
                            {match.matchScore}% match
                          </span>
                        </div>
                        <div className="mt-3 grid gap-2 md:grid-cols-2">
                          <div>
                            <div className="text-xs font-black uppercase text-slate-500">Matching</div>
                            <SkillPills skills={match.matchingSkills} emptyText="No direct skill overlap." />
                          </div>
                          <div>
                            <div className="text-xs font-black uppercase text-slate-500">Missing</div>
                            <SkillPills skills={match.missingSkills} emptyText="No missing skills." tone="missing" />
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              ) : (
                <div className="grid min-h-80 place-items-center rounded-[1.5rem] border border-dashed border-[#6aee68] bg-[#f4fff3] p-8 text-center dark:border-emerald-500/40 dark:bg-slate-950">
                  <div>
                    <IconSparkles className="mx-auto text-[#127917] dark:text-[#a3f6a0]" size={42} />
                    <h3 className="mt-3 text-xl font-black">AI recommendations will appear here</h3>
                    <p className="mt-2 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-300">
                      Select a job, upload your resume, and the analyzer will show ATS score, extracted skills, missing skills, and top matches.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
        )}

        <section id="jobs" className="grid gap-6 py-6 xl:grid-cols-[300px_1fr]">
          <aside className="h-fit rounded-[1.5rem] border border-emerald-950/10 bg-white/90 p-5 shadow-xl shadow-emerald-950/5 backdrop-blur dark:border-emerald-400/10 dark:bg-slate-900/90">
            <h2 className="text-lg font-black tracking-tight">Filter Jobs</h2>
            <div className="mt-5 grid gap-4">
              <Select label="Location" value={filters.location} options={uniqueValues.locations} onChange={(value) => updateFilter("location", value)} />
              <Select label="Job Type" value={filters.type} options={uniqueValues.types} onChange={(value) => updateFilter("type", value)} />
              <Select label="Category" value={filters.category} options={uniqueValues.categories} onChange={(value) => updateFilter("category", value)} />
              <button className="h-11 rounded-2xl border border-emerald-950/10 bg-white text-sm font-black text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-[#6aee68] hover:text-[#127917] dark:border-emerald-400/10 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-[#6aee68] dark:hover:text-[#a3f6a0]" onClick={() => { setFilters(initialFilters); loadJobs(initialFilters); }}>
                Clear Filters
              </button>
            </div>
          </aside>

          <div className="grid gap-6 2xl:grid-cols-[1fr_410px]">
            <div className="grid gap-4">
              {jobs.map((job) => (
                <button
                  key={job.id}
                  className={`premium-card rounded-[1.5rem] border bg-white/90 p-5 text-left shadow-lg shadow-emerald-950/5 backdrop-blur transition hover:-translate-y-1 hover:border-[#6aee68] hover:shadow-2xl hover:shadow-emerald-700/10 dark:bg-slate-900/90 dark:hover:border-[#6aee68] ${selectedJob?.id === job.id ? "border-[#1bc71e] ring-4 ring-[#cefbcc]/70 dark:ring-emerald-500/20" : "border-emerald-950/10 dark:border-emerald-400/10"}`}
                  onClick={() => setSelectedJobId(job.id)}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-xl font-bold">{job.title}</h3>
                      <p className="mt-1 font-semibold text-slate-600 dark:text-slate-300">{job.company}</p>
                    </div>
                    <span className="rounded-full bg-[#eafde8] px-3 py-1 text-xs font-black text-[#127917] ring-1 ring-[#cefbcc] dark:bg-emerald-500/10 dark:text-[#a3f6a0] dark:ring-emerald-400/10">{job.type}</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-3 text-sm font-medium text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1"><IconMapPin size={16} /> {job.location}</span>
                    <span className="flex items-center gap-1"><IconCurrencyRupee size={16} /> {formatSalary(job.salaryMin, job.salaryMax)}</span>
                    <span className="flex items-center gap-1"><IconCalendar size={16} /> {job.postedDate}</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {job.skills?.map((skill) => (
                      <span className="rounded-full bg-[#f4fff3] px-2.5 py-1 text-xs font-black text-slate-600 ring-1 ring-emerald-950/10 dark:bg-slate-950 dark:text-slate-300 dark:ring-emerald-400/10" key={skill}>{skill}</span>
                    ))}
                  </div>
                </button>
              ))}
              {jobs.length === 0 && (
                <div className="rounded-[1.5rem] border border-dashed border-[#6aee68] bg-white/80 p-8 text-center text-slate-500 shadow-sm dark:border-emerald-500/40 dark:bg-slate-900 dark:text-slate-400">
                  No jobs match your filters.
                </div>
              )}
            </div>

            <aside id="applications" className="h-fit rounded-[1.5rem] border border-emerald-950/10 bg-white/95 p-5 shadow-xl shadow-emerald-950/8 backdrop-blur dark:border-emerald-400/10 dark:bg-slate-900/95 2xl:sticky 2xl:top-24">
              {selectedJob && (
                <>
                  <h2 className="text-xl font-bold">{selectedJob.title}</h2>
                  <p className="mt-1 font-semibold text-slate-600 dark:text-slate-300">{selectedJob.company}</p>
                  <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">{selectedJob.description}</p>
                  {canApplyForJobs ? (
                    <div className="mt-5 border-t border-slate-200 pt-5 dark:border-slate-800">
                      <div className="rounded-3xl border border-emerald-950/10 bg-[#f4fff3] p-4 shadow-inner dark:border-emerald-400/10 dark:bg-slate-950">
                        <div className="flex items-start gap-3">
                          <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${selectedEligibility?.eligible ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" : "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"}`}>
                            {selectedEligibility?.eligible ? <IconShieldCheck size={22} /> : <IconLock size={22} />}
                          </div>
                          <div>
                            <h3 className="font-black">Eligibility Test</h3>
                            <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                              {selectedEligibility?.message || "Take a proctored role-based test before applying."}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-2 text-xs font-bold">
                              <span className="rounded-full bg-white px-2.5 py-1 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">Attempts {selectedEligibility?.attemptCount ?? 0}/{selectedEligibility?.maxAttempts ?? 3}</span>
                              <span className="rounded-full bg-white px-2.5 py-1 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">Pass mark 70%</span>
                              {selectedEligibility?.status && <span className="rounded-full bg-white px-2.5 py-1 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">Last score {selectedEligibility.score}%</span>}
                            </div>
                          </div>
                        </div>
                        {!selectedEligibility?.eligible && (
                          <button
                            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#1bc71e] to-[#127917] text-sm font-black text-white shadow-lg shadow-emerald-700/20 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-400 disabled:shadow-none dark:disabled:from-slate-700 dark:disabled:to-slate-700"
                            onClick={handleStartTest}
                            disabled={(selectedEligibility?.attemptCount ?? 0) >= (selectedEligibility?.maxAttempts ?? 3)}
                          >
                            <IconVideo size={18} /> Take Eligibility Test
                          </button>
                        )}
                      </div>

                      {selectedEligibility?.eligible && (
                        <>
                          <h3 className="mt-5 font-bold">Apply Now</h3>
                          <form className="mt-4 grid gap-3" onSubmit={handleApply}>
                            <Input placeholder="Full name" value={application.candidateName} onChange={(value) => setApplication({ ...application, candidateName: value })} />
                            <Input type="email" placeholder="Email address" value={application.email} onChange={(value) => setApplication({ ...application, email: value })} />
                            <Input placeholder="Phone number" value={application.phone} onChange={(value) => setApplication({ ...application, phone: value })} />
                            <Input placeholder="Resume link" value={application.resumeLink} onChange={(value) => setApplication({ ...application, resumeLink: value })} />
                            <textarea
                              className="min-h-24 rounded-md border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                              placeholder="Cover letter"
                              value={application.coverLetter}
                              onChange={(event) => setApplication({ ...application, coverLetter: event.target.value })}
                            />
                            <button className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#1bc71e] to-[#127917] text-sm font-black text-white shadow-lg shadow-emerald-700/20 transition hover:-translate-y-0.5 hover:shadow-xl">
                              <IconSend size={18} /> Submit Application
                            </button>
                          </form>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                      Recruiter accounts can review applicants from the application database below. Job applications are available to job seeker accounts.
                    </div>
                  )}
                </>
              )}
            </aside>
          </div>
        </section>

        {canApplyForJobs && (
        <section id="my-applications" className="rounded-[2rem] border border-emerald-950/10 bg-white/90 shadow-xl shadow-emerald-950/5 backdrop-blur dark:border-emerald-400/10 dark:bg-slate-900/90">
          <div className="p-5 md:p-8">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.2em] text-[#127917] dark:text-[#a3f6a0]">Job seeker dashboard</p>
                <h2 className="mt-1 text-2xl font-black tracking-tight">My Application Status</h2>
                <p className="mt-1 text-slate-600 dark:text-slate-300">Track each application from pending review to the recruiter's final decision.</p>
              </div>
              <button
                className="rounded-2xl border border-emerald-950/10 bg-white px-4 py-2 text-sm font-black text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-[#6aee68] hover:text-[#127917] dark:border-emerald-400/10 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-[#6aee68] dark:hover:text-[#a3f6a0]"
                onClick={() => loadApplications()}
              >
                Refresh Status
              </button>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              {applications.map((item) => (
                <ApplicationStatusCard key={item.id} application={item} job={jobsById.get(item.jobId)} />
              ))}
              {applications.length === 0 && (
                <div className="rounded-[1.5rem] border border-dashed border-[#6aee68] bg-[#f4fff3] p-8 text-center text-slate-500 dark:border-emerald-500/40 dark:bg-slate-950 dark:text-slate-400 lg:col-span-2">
                  No applications yet. Apply for a job to see the live status tracker here.
                </div>
              )}
            </div>
          </div>
        </section>
        )}

        {canApplyForJobs && (
        <section id="mock-interview" className="mt-6 rounded-[2rem] border border-emerald-950/10 bg-white/90 shadow-xl shadow-emerald-950/5 backdrop-blur dark:border-emerald-400/10 dark:bg-slate-900/90">
          <div className="border-b border-emerald-950/10 p-5 dark:border-emerald-400/10 md:p-8">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#127917] dark:text-[#a3f6a0]">AI interview practice</p>
            <h2 className="mt-1 text-2xl font-black tracking-tight">Mock Interview Coach</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Generate role-based questions, answer by text or voice, and receive scores for relevance, confidence, communication, technical accuracy, keywords, structure, grammar, and timing.</p>
          </div>

          <div className="grid gap-6 p-5 md:p-8 xl:grid-cols-[360px_1fr]">
            <form className="h-fit rounded-[1.5rem] border border-emerald-950/10 bg-[#f4fff3] p-5 dark:border-emerald-400/10 dark:bg-slate-950" onSubmit={handleStartMockInterview}>
              <h3 className="font-black">Role Selection</h3>
              <div className="mt-4 grid gap-3">
                <Input placeholder="Job role" value={mockInterviewForm.role} onChange={(value) => setMockInterviewForm({ ...mockInterviewForm, role: value })} />
                <Select label="Experience" value={mockInterviewForm.experienceLevel} options={["Entry Level", "1-3 years", "3-5 years", "5+ years"]} onChange={(value) => setMockInterviewForm({ ...mockInterviewForm, experienceLevel: value })} />
                <Select label="Interview Type" value={mockInterviewForm.interviewType} options={["HR", "TECHNICAL", "BEHAVIORAL", "CODING", "MIXED"]} onChange={(value) => setMockInterviewForm({ ...mockInterviewForm, interviewType: value as MockInterviewType })} />
                <button className="h-11 rounded-2xl bg-gradient-to-r from-[#1bc71e] to-[#127917] text-sm font-black text-white shadow-lg shadow-emerald-700/20 transition hover:-translate-y-0.5">
                  Start AI Mock Interview
                </button>
              </div>
              <div className="mt-5 rounded-2xl bg-white p-4 text-xs font-semibold leading-5 text-slate-600 ring-1 ring-emerald-950/10 dark:bg-slate-900 dark:text-slate-300 dark:ring-emerald-400/10">
                Score formula: relevance 20%, technical 20%, clarity 15%, confidence 10%, keyword coverage 15%, structure 10%, grammar 5%, timing 5%.
              </div>
            </form>

            <div className="grid gap-4">
              {mockSession ? (
                <>
                  <div className="rounded-[1.5rem] border border-emerald-950/10 bg-[#f4fff3] p-5 dark:border-emerald-400/10 dark:bg-slate-950">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">{mockSession.interviewType} interview - {mockSession.experienceLevel}</p>
                        <h3 className="mt-1 text-xl font-black">{mockSession.role}</h3>
                      </div>
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-[#127917] ring-1 ring-[#cefbcc] dark:bg-slate-900 dark:text-[#a3f6a0] dark:ring-emerald-400/10">
                        {formatDuration(mockAnswerSeconds)}
                      </span>
                    </div>

                    {mockSession.status !== "COMPLETED" && (
                      <>
                        <div className="mt-5 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-950/10 dark:bg-slate-900 dark:ring-emerald-400/10">
                          <div className="text-xs font-black uppercase text-slate-500">Question {mockQuestionIndex + 1}/{mockSession.questions.length}</div>
                          <p className="mt-2 text-lg font-black leading-7">{mockSession.questions[mockQuestionIndex]}</p>
                        </div>
                        <textarea
                          className="mt-4 min-h-36 w-full rounded-2xl border border-emerald-950/10 bg-white px-4 py-3 text-sm leading-6 outline-none transition focus:border-[#1bc71e] focus:ring-4 focus:ring-[#cefbcc]/60 dark:border-emerald-400/10 dark:bg-slate-900 dark:text-slate-100"
                          placeholder="Type your answer or use voice input..."
                          value={mockAnswer}
                          onChange={(event) => setMockAnswer(event.target.value)}
                        />
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button type="button" className="flex h-11 items-center gap-2 rounded-2xl border border-emerald-950/10 px-4 text-sm font-black text-[#127917] transition hover:bg-white dark:border-emerald-400/10 dark:text-[#a3f6a0] dark:hover:bg-slate-900" onClick={handleVoiceInput}>
                            <IconVideo size={18} /> {isListening ? "Listening..." : "Voice Answer"}
                          </button>
                          <button type="button" className="h-11 rounded-2xl bg-gradient-to-r from-[#1bc71e] to-[#127917] px-5 text-sm font-black text-white shadow-lg shadow-emerald-700/20 transition hover:-translate-y-0.5" onClick={handleSubmitMockAnswer}>
                            Submit Answer
                          </button>
                          <button type="button" className="h-11 rounded-2xl border border-slate-200 px-4 text-sm font-black text-slate-700 transition hover:bg-white dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900" onClick={handleCompleteMockInterview}>
                            Finish Interview
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="grid gap-4 lg:grid-cols-2">
                    {[...mockSession.answers].sort((a, b) => a.questionIndex - b.questionIndex).map((answer) => (
                      <MockAnswerCard key={answer.id} answer={answer} />
                    ))}
                  </div>

                  {mockSession.status === "COMPLETED" && <MockSummary session={mockSession} />}
                </>
              ) : (
                <div className="grid min-h-80 place-items-center rounded-[1.5rem] border border-dashed border-[#6aee68] bg-[#f4fff3] p-8 text-center dark:border-emerald-500/40 dark:bg-slate-950">
                  <div>
                    <IconSparkles className="mx-auto text-[#127917] dark:text-[#a3f6a0]" size={42} />
                    <h3 className="mt-3 text-xl font-black">Start a realistic AI practice interview</h3>
                    <p className="mt-2 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-300">Choose your role and type, then practice with generated questions and instant feedback.</p>
                  </div>
                </div>
              )}

              <div className="rounded-[1.5rem] border border-emerald-950/10 bg-white p-5 shadow-sm dark:border-emerald-400/10 dark:bg-slate-950">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-xl font-black">Previous Mock Interviews</h3>
                  <button className="rounded-2xl border border-emerald-950/10 px-4 py-2 text-sm font-black text-[#127917] transition hover:bg-[#eafde8] dark:border-emerald-400/10 dark:text-[#a3f6a0]" onClick={() => loadMockHistory()}>
                    Refresh
                  </button>
                </div>
                <div className="grid gap-3 lg:grid-cols-2">
                  {mockHistory.map((session) => (
                    <button key={session.id} className="rounded-2xl bg-[#f4fff3] p-4 text-left ring-1 ring-emerald-950/10 transition hover:-translate-y-0.5 dark:bg-slate-900 dark:ring-emerald-400/10" onClick={() => setMockSession(session)}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-black">{session.role}</div>
                          <div className="mt-1 text-xs font-bold text-slate-500">{session.interviewType} - {new Date(session.startedAt).toLocaleString()}</div>
                        </div>
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-[#127917] dark:bg-slate-950 dark:text-[#a3f6a0]">{session.overallScore}%</span>
                      </div>
                    </button>
                  ))}
                  {mockHistory.length === 0 && <div className="rounded-2xl border border-dashed border-[#6aee68] p-6 text-center text-sm font-semibold text-slate-500 dark:border-emerald-500/40 dark:text-slate-400 lg:col-span-2">No mock interview history yet.</div>}
                </div>
              </div>
            </div>
          </div>
        </section>
        )}

        <section id="interviews" className="mt-6 rounded-[2rem] border border-emerald-950/10 bg-white/90 shadow-xl shadow-emerald-950/5 backdrop-blur dark:border-emerald-400/10 dark:bg-slate-900/90">
          <div className="border-b border-emerald-950/10 p-5 dark:border-emerald-400/10 md:p-8">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#127917] dark:text-[#a3f6a0]">Interview scheduling</p>
            <h2 className="mt-1 text-2xl font-black tracking-tight">Calendar and Interview Slots</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Recruiters create slots after shortlisting. Accepted candidates book one suitable time and both sides receive interview details.</p>
          </div>

          <div className="grid gap-6 p-5 md:p-8 xl:grid-cols-[380px_1fr]">
            {canManageApplications ? (
              <form className="h-fit rounded-[1.5rem] border border-emerald-950/10 bg-[#f4fff3] p-5 dark:border-emerald-400/10 dark:bg-slate-950" onSubmit={handleCreateInterviewSlot}>
                <h3 className="font-black">Create Interview Slot</h3>
                <div className="mt-4 grid gap-3">
                  <Select
                    label="Job"
                    value={String(interviewForm.jobId || selectedJob?.id || "")}
                    options={jobs.filter((job) => currentUser.role === "ADMIN" || job.recruiterEmail === currentUser.email).map((job) => String(job.id))}
                    onChange={(value) => setInterviewForm({ ...interviewForm, jobId: Number(value) })}
                  />
                  <Input
                    type="datetime-local"
                    placeholder="Start time"
                    value={interviewForm.startTime}
                    onChange={(value) => setInterviewForm({ ...interviewForm, startTime: value })}
                    required
                  />
                  <Input
                    type="datetime-local"
                    placeholder="End time"
                    value={interviewForm.endTime}
                    onChange={(value) => setInterviewForm({ ...interviewForm, endTime: value })}
                    required
                  />
                  <Input
                    placeholder="Google Meet / Zoom link"
                    value={interviewForm.meetingLink}
                    onChange={(value) => setInterviewForm({ ...interviewForm, meetingLink: value })}
                  />
                  <Select
                    label="Calendar"
                    value={interviewForm.calendarProvider}
                    options={["Google Meet", "Zoom", "Outlook", "Local"]}
                    onChange={(value) => setInterviewForm({ ...interviewForm, calendarProvider: value })}
                  />
                  <button className="h-11 rounded-2xl bg-gradient-to-r from-[#1bc71e] to-[#127917] text-sm font-black text-white shadow-lg shadow-emerald-700/20 transition hover:-translate-y-0.5">
                    Publish Slot
                  </button>
                </div>
              </form>
            ) : (
              <div className="h-fit rounded-[1.5rem] border border-emerald-950/10 bg-[#f4fff3] p-5 dark:border-emerald-400/10 dark:bg-slate-950">
                <h3 className="font-black">Book an Interview</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">Available slots unlock for applications that recruiters have accepted.</p>
                <div className="mt-4 grid gap-2">
                  {applications.filter((item) => item.status === "ACCEPTED").map((item) => (
                    <button
                      key={item.id}
                      className={`rounded-2xl p-3 text-left text-sm font-bold transition hover:bg-white dark:hover:bg-slate-900 ${selectedApplicationForSlots === item.id ? "bg-white ring-1 ring-[#cefbcc] dark:bg-slate-900 dark:ring-emerald-400/10" : "bg-[#eafde8] dark:bg-emerald-500/10"}`}
                      onClick={() => handleLoadAvailableSlots(item.id)}
                    >
                      {jobsById.get(item.jobId)?.title || `Application #${item.id}`}
                      <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">{jobsById.get(item.jobId)?.company || item.candidateName}</span>
                    </button>
                  ))}
                  {applications.filter((item) => item.status === "ACCEPTED").length === 0 && (
                    <div className="rounded-2xl border border-dashed border-[#6aee68] p-4 text-center text-sm font-semibold text-slate-500 dark:border-emerald-500/40 dark:text-slate-400">
                      No accepted applications yet.
                    </div>
                  )}
                </div>
                {availableSlots.length > 0 && (
                  <div className="mt-4 grid gap-2">
                    <div className="text-xs font-black uppercase text-slate-500">Available slots</div>
                    {availableSlots.map((slot) => (
                      <button
                        key={slot.id}
                        className="rounded-2xl bg-white p-3 text-left text-sm font-bold ring-1 ring-emerald-950/10 transition hover:-translate-y-0.5 hover:text-[#127917] dark:bg-slate-900 dark:ring-emerald-400/10 dark:hover:text-[#a3f6a0]"
                        onClick={() => handleBookInterview(slot.id)}
                      >
                        {new Date(slot.startTime).toLocaleString()} - {new Date(slot.endTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        <span className="block text-xs font-semibold text-slate-500">{slot.meetingLink || "Meeting link will be shared"}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="grid gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-black">Interview Calendar</h3>
                <button className="rounded-2xl border border-emerald-950/10 px-4 py-2 text-sm font-black text-[#127917] transition hover:bg-[#eafde8] dark:border-emerald-400/10 dark:text-[#a3f6a0]" onClick={() => loadInterviews()}>
                  Refresh Calendar
                </button>
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                {interviews.map((slot) => (
                  <InterviewCard
                    key={slot.id}
                    slot={slot}
                    job={jobsById.get(slot.jobId)}
                    canManage={canManageApplications}
                    onStatusChange={handleInterviewStatus}
                    onSaveNotes={handleSaveInterviewNotes}
                  />
                ))}
                {interviews.length === 0 && (
                  <div className="rounded-[1.5rem] border border-dashed border-[#6aee68] bg-[#f4fff3] p-8 text-center text-sm font-semibold text-slate-500 dark:border-emerald-500/40 dark:bg-slate-950 dark:text-slate-400 lg:col-span-2">
                    No interviews scheduled yet.
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <section id="messages" className="mt-6 overflow-hidden rounded-[2rem] border border-emerald-950/10 bg-white/90 shadow-xl shadow-emerald-950/5 backdrop-blur dark:border-emerald-400/10 dark:bg-slate-900/90">
          <div className="border-b border-emerald-950/10 p-5 dark:border-emerald-400/10">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#127917] dark:text-[#a3f6a0]">Real-time messaging</p>
            <h2 className="mt-1 text-2xl font-black tracking-tight">Interview Chat</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Chat unlocks automatically after a recruiter accepts a candidate for the next hiring stage.</p>
          </div>

          <div className="grid min-h-[520px] md:grid-cols-[310px_1fr]">
            <aside className="border-b border-emerald-950/10 p-4 dark:border-emerald-400/10 md:border-b-0 md:border-r">
              <div className="grid gap-2">
                {chatRooms.map((room) => {
                  const otherEmail = room.recruiterEmail === currentUser.email ? room.jobSeekerEmail : room.recruiterEmail;
                  return (
                    <button
                      key={room.id}
                      className={`rounded-2xl p-4 text-left transition hover:bg-[#eafde8] dark:hover:bg-emerald-500/10 ${activeChatRoomId === room.id ? "bg-[#eafde8] ring-1 ring-[#cefbcc] dark:bg-emerald-500/10 dark:ring-emerald-400/10" : "bg-white dark:bg-slate-950"}`}
                      onClick={() => handleOpenChat(room)}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-black">{room.candidateName}</div>
                        <span className={`h-2.5 w-2.5 rounded-full ${onlineUsers[otherEmail] ? "bg-[#1bc71e]" : "bg-slate-300"}`} />
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-500 dark:text-slate-400">{room.jobTitle}</div>
                      <div className="mt-2 text-xs font-bold text-slate-400">{otherEmail}</div>
                    </button>
                  );
                })}
                {chatRooms.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-[#6aee68] bg-[#f4fff3] p-5 text-center text-sm font-semibold text-slate-500 dark:border-emerald-500/40 dark:bg-slate-950 dark:text-slate-400">
                    No unlocked chats yet.
                  </div>
                )}
              </div>
            </aside>

            <div className="flex min-h-[520px] flex-col">
              {activeChatRoomId ? (
                <>
                  <div className="flex-1 space-y-3 overflow-y-auto p-5">
                    {chatMessages.map((message) => {
                      const mine = message.senderEmail === currentUser.email;
                      return (
                        <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                          <div className={`max-w-[78%] rounded-3xl px-4 py-3 shadow-sm ${mine ? "bg-gradient-to-br from-[#1bc71e] to-[#127917] text-white" : "bg-[#f4fff3] text-slate-800 dark:bg-slate-950 dark:text-slate-100"}`}>
                            <div className="text-sm font-semibold">{message.content}</div>
                            {message.fileUrl && (
                              <a className={`mt-2 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-black ${mine ? "bg-white/15 text-white" : "bg-white text-[#127917] dark:bg-slate-900 dark:text-[#a3f6a0]"}`} href={`${API_ORIGIN}${message.fileUrl}`} target="_blank" rel="noreferrer">
                                <IconPaperclip size={14} /> {message.fileName || "Attachment"}
                              </a>
                            )}
                            <div className={`mt-1 text-[11px] font-bold ${mine ? "text-emerald-50/75" : "text-slate-400"}`}>
                              {message.createdAt ? new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                              {mine && (message.readAt ? " - Read" : " - Sent")}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {typingUser && <div className="text-sm font-bold text-[#127917] dark:text-[#a3f6a0]">{typingUser} is typing...</div>}
                  </div>

                  <form className="border-t border-emerald-950/10 p-4 dark:border-emerald-400/10" onSubmit={handleSendChat}>
                    <div className="flex flex-wrap gap-2">
                      <input
                        className="h-12 min-w-0 flex-1 rounded-2xl border border-emerald-950/10 bg-white px-4 text-sm shadow-sm outline-none transition focus:border-[#1bc71e] focus:ring-4 focus:ring-[#cefbcc]/60 dark:border-emerald-400/10 dark:bg-slate-950 dark:text-slate-100"
                        placeholder="Write an interview update..."
                        value={chatInput}
                        onChange={(event) => {
                          setChatInput(event.target.value);
                          const room = chatRooms.find((item) => item.id === activeChatRoomId);
                          if (room) notifyTyping(room);
                        }}
                      />
                      <label className="grid h-12 w-12 place-items-center rounded-2xl border border-emerald-950/10 bg-white text-[#127917] shadow-sm transition hover:bg-[#eafde8] dark:border-emerald-400/10 dark:bg-slate-950 dark:text-[#a3f6a0]">
                        <IconPaperclip size={20} />
                        <input className="sr-only" type="file" accept=".pdf,.docx,.png,.jpg,.jpeg,.txt" onChange={(event) => setChatFile(event.target.files?.[0] || null)} />
                      </label>
                      <button className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-r from-[#1bc71e] to-[#127917] text-white shadow-lg shadow-emerald-700/20 transition hover:-translate-y-0.5">
                        <IconSend size={20} />
                      </button>
                    </div>
                    {chatFile && <div className="mt-2 text-xs font-bold text-slate-500">Attached: {chatFile.name}</div>}
                  </form>
                </>
              ) : (
                <div className="grid flex-1 place-items-center p-8 text-center">
                  <div>
                    <IconMessageCircle className="mx-auto text-[#127917] dark:text-[#a3f6a0]" size={46} />
                    <h3 className="mt-3 text-xl font-black">Select a chat</h3>
                    <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">Accepted applications create private recruiter-candidate interview threads.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {canPostJobs && (
        <section id="post-job" className="mt-6 rounded-[2rem] border border-emerald-950/10 bg-white/90 shadow-xl shadow-emerald-950/5 backdrop-blur dark:border-emerald-400/10 dark:bg-slate-900/90">
          <div className="p-5 md:p-8">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.2em] text-[#127917] dark:text-[#a3f6a0]">Recruiter dashboard</p>
                <h2 className="mt-1 text-2xl font-black tracking-tight">Post a New Job</h2>
                <p className="mt-1 text-slate-600 dark:text-slate-300">Create an opening and publish it to the job list.</p>
              </div>
              {message && <p className="rounded-2xl bg-[#eafde8] px-4 py-2 text-sm font-black text-[#127917] ring-1 ring-[#cefbcc]">{message}</p>}
            </div>
            <form className="grid gap-4 md:grid-cols-2 lg:grid-cols-4" onSubmit={handleCreateJob}>
              <Input required placeholder="Job title" value={jobForm.title} onChange={(value) => setJobForm({ ...jobForm, title: value })} />
              <Input required placeholder="Company" value={jobForm.company} onChange={(value) => setJobForm({ ...jobForm, company: value })} />
              <Input required placeholder="Location" value={jobForm.location} onChange={(value) => setJobForm({ ...jobForm, location: value })} />
              <Select value={jobForm.type} options={["Full Time", "Part Time", "Remote", "Internship"]} onChange={(value) => setJobForm({ ...jobForm, type: value })} />
              <Select value={jobForm.category} options={["Engineering", "Design", "Analytics", "Human Resources", "Sales"]} onChange={(value) => setJobForm({ ...jobForm, category: value })} />
              <Input required type="number" placeholder="Min salary" value={jobForm.salaryMin} onChange={(value) => setJobForm({ ...jobForm, salaryMin: value })} />
              <Input required type="number" placeholder="Max salary" value={jobForm.salaryMax} onChange={(value) => setJobForm({ ...jobForm, salaryMax: value })} />
              <Input required placeholder="Experience" value={jobForm.experience} onChange={(value) => setJobForm({ ...jobForm, experience: value })} />
              <Input required placeholder="Skills comma separated" value={jobForm.skills} onChange={(value) => setJobForm({ ...jobForm, skills: value })} />
              <textarea
                required
                className="min-h-24 rounded-md border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 md:col-span-2 lg:col-span-3"
                placeholder="Job description"
                value={jobForm.description}
                onChange={(event) => setJobForm({ ...jobForm, description: event.target.value })}
              />
              <button className="h-12 self-end rounded-2xl bg-gradient-to-r from-[#1bc71e] to-[#127917] px-5 text-sm font-black text-white shadow-lg shadow-emerald-700/20 transition hover:-translate-y-0.5 hover:shadow-xl">Publish Job</button>
            </form>
          </div>
        </section>
        )}

        {canManageApplications && (
        <section id="reports" className="py-6">
          <div className="overflow-hidden rounded-[2rem] border border-emerald-950/10 bg-white/90 shadow-xl shadow-emerald-950/5 backdrop-blur dark:border-emerald-400/10 dark:bg-slate-900/90">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-950/10 p-5 dark:border-emerald-400/10">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.2em] text-[#127917] dark:text-[#a3f6a0]">Candidate pipeline</p>
                <h2 className="mt-1 text-2xl font-black tracking-tight">Recruiter Application Management</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Review candidates for your jobs and update decisions. Accepted or rejected decisions trigger email notifications.</p>
              </div>
              <button
                className="rounded-2xl border border-emerald-950/10 bg-white px-4 py-2 text-sm font-black text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-[#6aee68] hover:text-[#127917] dark:border-emerald-400/10 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-[#6aee68] dark:hover:text-[#a3f6a0]"
                onClick={() => loadApplications()}
              >
                Refresh Applications
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1080px] text-left text-sm">
                <thead className="bg-[#f4fff3] text-xs uppercase text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3">Candidate</th>
                    <th className="px-5 py-3">Job</th>
                    <th className="px-5 py-3">Contact</th>
                    <th className="px-5 py-3">Skill Test</th>
                    <th className="px-5 py-3">Applied At</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {applications.map((item) => (
                    <tr key={item.id} className="align-top">
                      <td className="px-5 py-4">
                        <div className="font-bold text-slate-900 dark:text-slate-100">{item.candidateName}</div>
                        <a className="text-emerald-700 hover:underline dark:text-emerald-400" href={item.resumeLink} target="_blank" rel="noreferrer">Resume</a>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-bold text-slate-900 dark:text-slate-100">{jobsById.get(item.jobId)?.title || `Job #${item.jobId}`}</div>
                        <div className="text-slate-500 dark:text-slate-400">{jobsById.get(item.jobId)?.company || "Posted job"}</div>
                      </td>
                      <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                        <div>{item.email}</div>
                        <div>{item.phone}</div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-black text-slate-900 dark:text-slate-100">{item.testScore ?? 0}%</div>
                        <div className="mt-1 max-w-56 text-xs leading-5 text-slate-500 dark:text-slate-400">{item.proctoringSummary || "No summary available"}</div>
                      </td>
                      <td className="px-5 py-4 text-slate-600 dark:text-slate-300">{item.appliedAt ? new Date(item.appliedAt).toLocaleString() : "-"}</td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-black ring-1 ${statusTone[item.status]}`}>
                          {statusLabels[item.status]}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <select
                          className="h-10 rounded-2xl border border-emerald-950/10 bg-white px-3 text-sm font-bold outline-none transition focus:border-[#1bc71e] dark:border-emerald-400/10 dark:bg-slate-950 dark:text-slate-100"
                          value={item.status}
                          onChange={(event) => handleStatusChange(item.id, event.target.value as ApplicationStatus)}
                        >
                          <option value="PENDING">Pending</option>
                          <option value="ACCEPTED">Accepted</option>
                          <option value="REJECTED">Rejected</option>
                        </select>
                        <button
                          className="ml-2 h-10 rounded-2xl border border-rose-200 px-3 text-sm font-bold text-rose-700 transition hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
                          onClick={() => handleDeleteApplication(item.id)}
                        >
                          Delete
                        </button>
                        {item.status === "ACCEPTED" && (
                          <button
                            className="mt-2 h-10 rounded-2xl border border-emerald-200 px-3 text-sm font-black text-[#127917] transition hover:bg-[#eafde8] dark:border-emerald-500/20 dark:text-[#a3f6a0] dark:hover:bg-emerald-500/10"
                            onClick={() => handleCreateChat(item.id)}
                          >
                            Open Chat
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {applications.length === 0 && (
                    <tr>
                      <td className="px-5 py-8 text-center text-slate-500 dark:text-slate-400" colSpan={7}>
                        No applications received yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-6 overflow-hidden rounded-[2rem] border border-emerald-950/10 bg-white/90 shadow-xl shadow-emerald-950/5 backdrop-blur dark:border-emerald-400/10 dark:bg-slate-900/90">
            <div className="border-b border-emerald-950/10 p-5 dark:border-emerald-400/10">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-[#127917] dark:text-[#a3f6a0]">Proctoring intelligence</p>
              <h2 className="mt-1 text-2xl font-black tracking-tight">Skill Test Reports</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Recruiters can review scores, attempt status, and proctoring activity before making a hiring decision.</p>
            </div>
            <div className="grid gap-4 p-5 lg:grid-cols-2">
              {testReports.map((report) => (
                <article key={report.attempt.id} className="premium-card rounded-[1.5rem] border border-emerald-950/10 bg-[#f4fff3] p-4 shadow-sm dark:border-emerald-400/10 dark:bg-slate-950">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">Attempt #{report.attempt.id}</p>
                      <h3 className="mt-1 font-black">{jobsById.get(report.attempt.jobId)?.title || `Job #${report.attempt.jobId}`}</h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300">{report.attempt.candidateEmail}</p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-black ring-1 ${report.attempt.status === "PASSED" ? "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/20" : report.attempt.status === "FAILED" ? "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20" : "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20"}`}>
                      {report.attempt.status}
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-md bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
                      <div className="text-2xl font-black">{report.attempt.score}%</div>
                      <div className="text-xs font-bold text-slate-500">Score</div>
                    </div>
                    <div className="rounded-md bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
                      <div className="text-2xl font-black">{report.attempt.correctAnswers}/{report.attempt.totalQuestions}</div>
                      <div className="text-xs font-bold text-slate-500">Correct</div>
                    </div>
                    <div className="rounded-md bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
                      <div className="text-2xl font-black">{report.logs.length}</div>
                      <div className="text-xs font-bold text-slate-500">Logs</div>
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{report.attempt.proctoringSummary || "No suspicious activity recorded."}</p>
                </article>
              ))}
              {testReports.length === 0 && (
                <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-slate-500 dark:border-slate-700 dark:text-slate-400 lg:col-span-2">
                  No skill test attempts yet.
                </div>
              )}
            </div>
          </div>
        </section>
        )}

        <section id="about" className="pb-8">
          <div className="rounded-[2rem] border border-emerald-950/10 bg-white/90 p-6 shadow-xl shadow-emerald-950/5 backdrop-blur dark:border-emerald-400/10 dark:bg-slate-900/90">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#127917] dark:text-[#a3f6a0]">Admin overview</p>
            <h2 className="mt-1 text-2xl font-black tracking-tight">Project Modules</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <Info title="Frontend" text="React, Vite, Tailwind, Mantine, Tabler icons, responsive dashboards and forms." />
              <Info title="Backend" text="Java Spring Boot REST API with validation, CORS, seeded data, job posting, and applications." />
              <Info title="Submission Ready" text="Runs locally with separate frontend and backend commands and needs no database setup." />
            </div>
          </div>
          <footer className="mt-6 rounded-[2rem] border border-emerald-950/10 bg-[#062d0a] p-6 text-white shadow-xl shadow-emerald-950/10 dark:border-emerald-400/10">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xl font-black">HireNest</div>
                <p className="mt-1 text-sm text-emerald-50/75">Premium job portal UI with skill-tested hiring workflows.</p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs font-black uppercase tracking-wide text-[#a3f6a0]">
                <span>React</span>
                <span>Spring Boot</span>
                <span>Proctored Tests</span>
              </div>
            </div>
          </footer>
        </section>
      </main>
      </div>

      {activeTest && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 px-4 py-6 backdrop-blur">
          <section className="mx-auto grid max-w-6xl gap-4 rounded-[2rem] border border-emerald-400/20 bg-white p-4 text-slate-950 shadow-2xl shadow-emerald-950/30 dark:bg-slate-900 dark:text-slate-50 lg:grid-cols-[300px_1fr]">
            <aside className="rounded-[1.5rem] border border-emerald-950/10 bg-[#f4fff3] p-4 dark:border-emerald-400/10 dark:bg-slate-950">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-black uppercase text-emerald-700 dark:text-emerald-400">Proctored test</p>
                  <h2 className="mt-1 text-xl font-black">Eligibility Check</h2>
                </div>
                <span className="rounded-full bg-amber-50 px-3 py-1 text-sm font-black text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20">
                  {formatDuration(secondsLeft)}
                </span>
              </div>

              <video ref={videoRef} className="mt-4 aspect-video w-full rounded-2xl bg-slate-950 object-cover shadow-lg shadow-slate-950/20" autoPlay muted playsInline />

              <div className="mt-4 grid gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
                <span className="flex items-center gap-2"><IconVideo size={17} /> Webcam monitoring active</span>
                <span className="flex items-center gap-2"><IconShieldCheck size={17} /> Full-screen and tab activity tracked</span>
                <span className="flex items-center gap-2"><IconAlertTriangle size={17} /> Copy-paste and multiple faces logged</span>
              </div>

              <div className="mt-4 rounded-2xl border border-emerald-950/10 bg-white p-3 dark:border-emerald-400/10 dark:bg-slate-900">
                <div className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">Activity logs</div>
                <div className="mt-2 max-h-40 space-y-2 overflow-auto text-xs text-slate-600 dark:text-slate-300">
                  {proctorLogs.map((log, index) => (
                    <div key={`${log.eventType}-${index}`} className="rounded-xl bg-[#f4fff3] p-2 dark:bg-slate-950">
                      <strong>{log.eventType.replace(/_/g, " ")}</strong>
                      <div>{log.message}</div>
                    </div>
                  ))}
                  {proctorLogs.length === 0 && <p>No warnings recorded.</p>}
                </div>
              </div>
            </aside>

            <div className="grid gap-4">
              <div className="rounded-[1.5rem] border border-emerald-950/10 bg-[#f4fff3] p-4 dark:border-emerald-400/10 dark:bg-slate-950">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-2xl font-black">{selectedJob?.title} Skill Test</h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Answer all questions independently. Passing score is {activeTest.passPercentage}%.</p>
                  </div>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-[#127917] ring-1 ring-[#cefbcc] dark:bg-slate-900 dark:text-[#a3f6a0] dark:ring-emerald-400/10">
                    Attempt {activeTest.attemptNumber}
                  </span>
                </div>
              </div>

              <div className="grid gap-3">
                {activeTest.questions.map((question, index) => (
                  <fieldset key={question.id} className="rounded-[1.5rem] border border-emerald-950/10 bg-white p-4 shadow-sm dark:border-emerald-400/10 dark:bg-slate-950">
                    <legend className="px-1 text-sm font-black">Q{index + 1}. {question.question}</legend>
                    <div className="mt-3 grid gap-2">
                      {question.options.map((option) => (
                        <label key={option} className={`flex items-center gap-3 rounded-2xl border p-3 text-sm font-semibold transition hover:-translate-y-0.5 ${testAnswers[question.id] === option ? "border-[#1bc71e] bg-[#eafde8] text-[#062d0a] shadow-sm dark:bg-emerald-500/10 dark:text-emerald-200" : "border-emerald-950/10 bg-white dark:border-emerald-400/10 dark:bg-slate-900"}`}>
                          <input
                            type="radio"
                            name={question.id}
                            value={option}
                            checked={testAnswers[question.id] === option}
                            onChange={() => setTestAnswers((current) => ({ ...current, [question.id]: option }))}
                          />
                          {option}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] border border-emerald-950/10 bg-white p-4 shadow-sm dark:border-emerald-400/10 dark:bg-slate-950">
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                  Answered {Object.keys(testAnswers).length}/{activeTest.questions.length}
                </p>
                <div className="flex gap-2">
                  <button className="h-11 rounded-2xl border border-emerald-950/10 px-4 text-sm font-bold transition hover:bg-[#eafde8] dark:border-emerald-400/10 dark:hover:bg-emerald-500/10" onClick={stopProctoring}>
                    Cancel
                  </button>
                  <button className="h-11 rounded-2xl bg-gradient-to-r from-[#1bc71e] to-[#127917] px-5 text-sm font-black text-white shadow-lg shadow-emerald-700/20 transition hover:-translate-y-0.5 hover:shadow-xl" onClick={handleSubmitTest}>
                    Submit Test
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {testResult && (
        <div className="fixed bottom-4 right-4 z-40 max-w-sm rounded-lg border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start gap-3">
            <div className={`grid h-10 w-10 place-items-center rounded-lg ${testResult.status === "PASSED" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" : "bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300"}`}>
              {testResult.status === "PASSED" ? <IconCircleCheck size={22} /> : <IconX size={22} />}
            </div>
            <div>
              <h3 className="font-black">Test {testResult.status.toLowerCase()}</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Score {testResult.score}%. {testResult.status === "PASSED" ? "Apply Now is unlocked." : "You can retry until the attempt limit is reached."}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

type StatProps = {
  icon: ReactNode;
  label: string;
  value: number;
};

function Stat({ icon, label, value }: StatProps) {
  return (
    <div className="premium-card rounded-[1.5rem] border border-emerald-950/10 bg-[#f4fff3] p-5 shadow-lg shadow-emerald-950/5 transition hover:-translate-y-1 hover:shadow-xl dark:border-emerald-400/10 dark:bg-slate-950">
      <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-white text-[#127917] shadow-sm ring-1 ring-emerald-950/10 dark:bg-slate-900 dark:text-[#a3f6a0] dark:ring-emerald-400/10">{icon}</div>
      <div className="text-3xl font-black tracking-tight">{value}</div>
      <div className="mt-1 text-sm font-semibold text-slate-500 dark:text-slate-400">{label}</div>
    </div>
  );
}

type ApplicationStatusCardProps = {
  application: JobApplication;
  job?: Job;
};

function ApplicationStatusCard({ application, job }: ApplicationStatusCardProps) {
  return (
    <article className="premium-card rounded-[1.5rem] border border-emerald-950/10 bg-[#f4fff3] p-5 shadow-lg shadow-emerald-950/5 dark:border-emerald-400/10 dark:bg-slate-950">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">Application #{application.id}</p>
          <h3 className="mt-1 text-xl font-black text-slate-950 dark:text-white">{job?.title || `Job #${application.jobId}`}</h3>
          <p className="mt-1 font-semibold text-slate-600 dark:text-slate-300">{job?.company || "Company details loading"}</p>
        </div>
        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-black ring-1 ${statusTone[application.status]}`}>
          {statusLabels[application.status]}
        </span>
      </div>

      <StatusTracker status={application.status} />

      <div className="mt-5 grid gap-2 text-sm text-slate-600 dark:text-slate-300 sm:grid-cols-2">
        <span className="flex items-center gap-2"><IconCalendar size={16} /> {application.appliedAt ? new Date(application.appliedAt).toLocaleString() : "Just now"}</span>
        <span className="flex items-center gap-2"><IconMail size={16} /> {application.email}</span>
      </div>
    </article>
  );
}

function StatusTracker({ status }: { status: ApplicationStatus }) {
  const steps: Array<{ key: ApplicationStatus; label: string; icon: ReactNode }> = [
    { key: "PENDING", label: "Pending", icon: <IconClock size={18} /> },
    { key: "ACCEPTED", label: "Accepted", icon: <IconCircleCheck size={18} /> },
    { key: "REJECTED", label: "Rejected", icon: <IconX size={18} /> },
  ];

  return (
    <div className="mt-6">
      <div className="grid grid-cols-3 gap-2">
        {steps.map((step) => {
          const isActive = status === step.key;
          const isResolvedPending = step.key === "PENDING" && status !== "PENDING";
          const isMuted = !isActive && !isResolvedPending;
          return (
            <div key={step.key} className="relative grid gap-2 text-center">
              <div
                className={`mx-auto grid h-11 w-11 place-items-center rounded-full ring-4 transition duration-300 ${
                  isActive
                    ? `${statusTone[step.key]} scale-105 animate-pulse`
                    : isResolvedPending
                      ? "bg-emerald-600 text-white ring-emerald-100 dark:ring-emerald-500/20"
                      : "bg-white text-slate-400 ring-slate-100 dark:bg-slate-900 dark:text-slate-500 dark:ring-slate-800"
                }`}
              >
                {step.icon}
              </div>
              <div className={`text-xs font-black uppercase ${isMuted ? "text-slate-400 dark:text-slate-500" : "text-slate-900 dark:text-slate-100"}`}>
                {step.label}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className={`h-2 rounded-full transition ${status === "PENDING" ? "bg-amber-300 dark:bg-amber-500" : "bg-emerald-500"}`} />
        <div className={`h-2 rounded-full transition ${status === "ACCEPTED" ? "bg-emerald-500" : status === "REJECTED" ? "bg-rose-500" : "bg-slate-200 dark:bg-slate-800"}`} />
      </div>
    </div>
  );
}

function InterviewCard({
  slot,
  job,
  canManage,
  onStatusChange,
  onSaveNotes,
}: {
  slot: InterviewSlot;
  job?: Job;
  canManage: boolean;
  onStatusChange: (slot: InterviewSlot, status: InterviewStatus) => void;
  onSaveNotes: (slot: InterviewSlot, recruiterNotes: string) => void;
}) {
  const [notes, setNotes] = useState(slot.recruiterNotes || "");

  return (
    <article className="premium-card rounded-[1.5rem] border border-emerald-950/10 bg-[#f4fff3] p-5 shadow-sm dark:border-emerald-400/10 dark:bg-slate-950">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">Interview #{slot.id}</p>
          <h4 className="mt-1 text-lg font-black">{job?.title || `Job #${slot.jobId}`}</h4>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{slot.candidateName || "Open recruiter slot"}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-black ring-1 ${interviewTone[slot.status]}`}>
          {slot.status}
        </span>
      </div>

      <div className="mt-4 grid gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
        <span className="flex items-center gap-2"><IconCalendar size={16} /> {new Date(slot.startTime).toLocaleString()}</span>
        <span className="flex items-center gap-2"><IconClock size={16} /> Ends {new Date(slot.endTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
        {slot.meetingLink && (
          <a className="flex items-center gap-2 text-[#127917] hover:underline dark:text-[#a3f6a0]" href={slot.meetingLink} target="_blank" rel="noreferrer">
            <IconVideo size={16} /> Join meeting
          </a>
        )}
        {slot.calendarEventId && <span className="text-xs text-slate-500">Calendar event: {slot.calendarEventId}</span>}
      </div>

      {canManage && slot.status !== "AVAILABLE" && (
        <div className="mt-4 grid gap-2">
          <textarea
            className="min-h-20 rounded-2xl border border-emerald-950/10 bg-white px-3 py-2 text-sm outline-none transition focus:border-[#1bc71e] dark:border-emerald-400/10 dark:bg-slate-900 dark:text-slate-100"
            placeholder="Recruiter interview notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <button className="rounded-2xl border border-emerald-950/10 px-3 py-2 text-xs font-black text-[#127917] transition hover:bg-[#eafde8] dark:border-emerald-400/10 dark:text-[#a3f6a0]" onClick={() => onSaveNotes(slot, notes)}>
              Save Notes
            </button>
            <button className="rounded-2xl border border-slate-200 px-3 py-2 text-xs font-black text-slate-700 transition hover:bg-white dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900" onClick={() => onStatusChange(slot, "COMPLETED")}>
              Complete
            </button>
            <button className="rounded-2xl border border-rose-200 px-3 py-2 text-xs font-black text-rose-700 transition hover:bg-rose-50 dark:border-rose-500/20 dark:text-rose-300 dark:hover:bg-rose-500/10" onClick={() => onStatusChange(slot, "CANCELLED")}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

function MockAnswerCard({ answer }: { answer: MockInterviewAnswer }) {
  return (
    <article className="rounded-[1.5rem] border border-emerald-950/10 bg-[#f4fff3] p-5 shadow-sm dark:border-emerald-400/10 dark:bg-slate-950">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase text-slate-500">Question {answer.questionIndex + 1}</p>
          <h4 className="mt-1 line-clamp-2 font-black">{answer.question}</h4>
        </div>
        <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-[#127917] ring-1 ring-[#cefbcc] dark:bg-slate-900 dark:text-[#a3f6a0] dark:ring-emerald-400/10">
          {answer.totalScore}%
        </span>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{answer.feedback}</p>
      <div className="mt-4 grid grid-cols-2 gap-2 text-center text-xs font-bold sm:grid-cols-4">
        <ScoreTile label="Relevance" value={answer.relevanceScore} />
        <ScoreTile label="Technical" value={answer.technicalScore} />
        <ScoreTile label="Clarity" value={answer.clarityScore} />
        <ScoreTile label="Confidence" value={answer.confidenceScore} />
        <ScoreTile label="Keywords" value={answer.keywordScore} />
        <ScoreTile label="Structure" value={answer.structureScore} />
        <ScoreTile label="Grammar" value={answer.grammarScore} />
        <ScoreTile label="Timing" value={answer.timeScore} />
      </div>
      <SkillPills skills={answer.expectedKeywords.slice(0, 8)} emptyText="No expected keywords returned." />
    </article>
  );
}

function MockSummary({ session }: { session: MockInterviewSession }) {
  return (
    <section className="rounded-[1.5rem] border border-emerald-950/10 bg-gradient-to-br from-[#062d0a] to-[#127917] p-5 text-white shadow-xl shadow-emerald-950/20">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#a3f6a0]">Feedback dashboard</p>
          <h3 className="mt-1 text-2xl font-black">Overall Score {session.overallScore}%</h3>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-emerald-50/80">{session.summaryFeedback}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 text-center text-xs font-bold">
          <div className="rounded-2xl bg-white/10 p-3"><div className="text-xl font-black">{session.confidenceScore}%</div><div>Confidence</div></div>
          <div className="rounded-2xl bg-white/10 p-3"><div className="text-xl font-black">{session.communicationScore}%</div><div>Communication</div></div>
          <div className="rounded-2xl bg-white/10 p-3"><div className="text-xl font-black">{session.technicalScore}%</div><div>Technical</div></div>
          <div className="rounded-2xl bg-white/10 p-3"><div className="text-xl font-black">{session.timeManagementScore}%</div><div>Timing</div></div>
        </div>
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-3">
        <FeedbackList title="Strengths" items={session.strengths} />
        <FeedbackList title="Weaknesses" items={session.weaknesses} />
        <FeedbackList title="Suggestions" items={session.suggestions} />
      </div>
    </section>
  );
}

function ScoreTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-white p-2 ring-1 ring-emerald-950/10 dark:bg-slate-900 dark:ring-emerald-400/10">
      <div className="text-base font-black text-[#127917] dark:text-[#a3f6a0]">{value}%</div>
      <div className="text-[11px] text-slate-500">{label}</div>
    </div>
  );
}

function FeedbackList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-2xl bg-white/10 p-4">
      <h4 className="font-black">{title}</h4>
      <div className="mt-2 grid gap-2 text-sm text-emerald-50/85">
        {(items.length ? items : ["No items yet."]).map((item) => <span key={item}>- {item}</span>)}
      </div>
    </div>
  );
}

function SkillPills({ skills, emptyText, tone = "match" }: { skills: string[]; emptyText: string; tone?: "match" | "missing" }) {
  if (!skills || skills.length === 0) {
    return <p className="mt-2 text-sm font-semibold text-slate-500 dark:text-slate-400">{emptyText}</p>;
  }

  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {skills.map((skill) => (
        <span
          key={skill}
          className={`rounded-full px-2.5 py-1 text-xs font-black ring-1 ${
            tone === "missing"
              ? "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20"
              : "bg-[#eafde8] text-[#127917] ring-[#cefbcc] dark:bg-emerald-500/10 dark:text-[#a3f6a0] dark:ring-emerald-400/10"
          }`}
        >
          {skill}
        </span>
      ))}
    </div>
  );
}

type SelectProps = {
  label?: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
};

function Select({ label, value, options, onChange }: SelectProps) {
  return (
    <label className="grid gap-1.5 text-sm font-bold text-slate-700 dark:text-slate-300">
      {label && <span>{label}</span>}
      <select
        className="h-11 rounded-2xl border border-emerald-950/10 bg-white px-3 text-sm font-semibold shadow-sm outline-none transition focus:border-[#1bc71e] focus:ring-4 focus:ring-[#cefbcc]/60 dark:border-emerald-400/10 dark:bg-slate-950 dark:text-slate-100 dark:focus:ring-emerald-500/10"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  );
}

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  value: string;
  onChange: (value: string) => void;
};

function Input({ value, onChange, ...props }: InputProps) {
  return (
    <input
      className="h-11 rounded-2xl border border-emerald-950/10 bg-white px-3 text-sm shadow-sm outline-none transition focus:border-[#1bc71e] focus:ring-4 focus:ring-[#cefbcc]/60 dark:border-emerald-400/10 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-emerald-500/10"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      {...props}
    />
  );
}

type InfoProps = {
  title: string;
  text: string;
};

function Info({ title, text }: InfoProps) {
  return (
    <div className="premium-card rounded-[1.5rem] border border-emerald-950/10 bg-[#f4fff3] p-4 shadow-sm dark:border-emerald-400/10 dark:bg-slate-950">
      <h3 className="font-black">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{text}</p>
    </div>
  );
}

export default HomePage;
