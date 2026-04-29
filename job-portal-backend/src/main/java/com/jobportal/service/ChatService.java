package com.jobportal.service;

import com.jobportal.model.ApplicationStatus;
import com.jobportal.model.ChatMessage;
import com.jobportal.model.ChatRoom;
import com.jobportal.model.ChatSocketEvent;
import com.jobportal.model.Job;
import com.jobportal.model.JobApplication;
import com.jobportal.repository.ChatMessageRepository;
import com.jobportal.repository.ChatRoomRepository;
import com.jobportal.repository.JobApplicationRepository;
import com.jobportal.repository.JobRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

@Service
public class ChatService {
    private final ChatRoomRepository chatRoomRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final JobApplicationRepository applicationRepository;
    private final JobRepository jobRepository;
    private final ChatRealtimeService realtimeService;

    public ChatService(ChatRoomRepository chatRoomRepository,
                       ChatMessageRepository chatMessageRepository,
                       JobApplicationRepository applicationRepository,
                       JobRepository jobRepository,
                       ChatRealtimeService realtimeService) {
        this.chatRoomRepository = chatRoomRepository;
        this.chatMessageRepository = chatMessageRepository;
        this.applicationRepository = applicationRepository;
        this.jobRepository = jobRepository;
        this.realtimeService = realtimeService;
    }

    public Optional<ChatRoom> createRoomForApplication(Long applicationId) {
        return applicationRepository.findById(applicationId)
                .filter(application -> application.getStatus() == ApplicationStatus.ACCEPTED)
                .flatMap(application -> jobRepository.findById(application.getJobId()).map(job -> createRoom(application, job)));
    }

    public List<ChatRoom> rooms(String userEmail) {
        return chatRoomRepository.findByRecruiterEmailIgnoreCaseOrJobSeekerEmailIgnoreCaseOrderByLastMessageAtDesc(userEmail, userEmail);
    }

    public List<ChatMessage> messages(Long roomId, String userEmail) {
        ChatRoom room = requireParticipant(roomId, userEmail);
        chatMessageRepository.findByRoomIdOrderByCreatedAtAsc(room.getId()).stream()
                .filter(message -> message.getRecipientEmail().equalsIgnoreCase(userEmail) && message.getReadAt() == null)
                .forEach(message -> {
                    message.setReadAt(LocalDateTime.now());
                    chatMessageRepository.save(message);
                });
        return chatMessageRepository.findByRoomIdOrderByCreatedAtAsc(room.getId());
    }

    public ChatMessage sendMessage(Long roomId, String senderEmail, String content) {
        ChatRoom room = requireParticipant(roomId, senderEmail);
        String recipientEmail = recipient(room, senderEmail);
        ChatMessage message = new ChatMessage();
        message.setRoomId(roomId);
        message.setSenderEmail(senderEmail);
        message.setRecipientEmail(recipientEmail);
        message.setContent(content == null ? "" : content.trim());
        message.setCreatedAt(LocalDateTime.now());
        ChatMessage saved = chatMessageRepository.save(message);
        touchRoom(room);
        publish(room, saved);
        return saved;
    }

    public ChatMessage sendFile(Long roomId, String senderEmail, MultipartFile file) {
        validateFile(file);
        ChatRoom room = requireParticipant(roomId, senderEmail);
        String recipientEmail = recipient(room, senderEmail);
        String storedName = UUID.randomUUID() + "-" + safeName(file.getOriginalFilename());
        Path uploadDir = Path.of("uploads", "chat");
        try {
            Files.createDirectories(uploadDir);
            file.transferTo(uploadDir.resolve(storedName));
        } catch (IOException exception) {
            throw new IllegalArgumentException("Could not store file");
        }

        ChatMessage message = new ChatMessage();
        message.setRoomId(roomId);
        message.setSenderEmail(senderEmail);
        message.setRecipientEmail(recipientEmail);
        message.setContent("Shared a file");
        message.setFileName(file.getOriginalFilename());
        message.setFileUrl("/api/chat/files/" + storedName);
        message.setContentType(file.getContentType());
        message.setCreatedAt(LocalDateTime.now());
        ChatMessage saved = chatMessageRepository.save(message);
        touchRoom(room);
        publish(room, saved);
        return saved;
    }

    public Path filePath(String fileName) {
        return Path.of("uploads", "chat").resolve(fileName).normalize();
    }

    public long unreadCount(Long roomId, String userEmail) {
        return chatMessageRepository.countByRoomIdAndRecipientEmailIgnoreCaseAndReadAtIsNull(roomId, userEmail);
    }

    public boolean canAccess(Long roomId, String userEmail) {
        return chatRoomRepository.findById(roomId)
                .map(room -> isParticipant(room, userEmail))
                .orElse(false);
    }

    public Optional<ChatRoom> findRoom(Long roomId) {
        return chatRoomRepository.findById(roomId);
    }

    private ChatRoom createRoom(JobApplication application, Job job) {
        return chatRoomRepository.findByApplicationId(application.getId()).orElseGet(() -> {
            ChatRoom room = new ChatRoom();
            room.setApplicationId(application.getId());
            room.setJobId(job.getId());
            room.setRecruiterEmail(job.getRecruiterEmail());
            room.setJobSeekerEmail(application.getEmail());
            room.setCandidateName(application.getCandidateName());
            room.setJobTitle(job.getTitle());
            room.setCreatedAt(LocalDateTime.now());
            room.setLastMessageAt(LocalDateTime.now());
            return chatRoomRepository.save(room);
        });
    }

    private ChatRoom requireParticipant(Long roomId, String userEmail) {
        ChatRoom room = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("Chat room not found"));
        if (!isParticipant(room, userEmail)) {
            throw new IllegalArgumentException("You do not have access to this chat");
        }
        return room;
    }

    private boolean isParticipant(ChatRoom room, String userEmail) {
        return userEmail != null && (room.getRecruiterEmail().equalsIgnoreCase(userEmail) || room.getJobSeekerEmail().equalsIgnoreCase(userEmail));
    }

    private String recipient(ChatRoom room, String senderEmail) {
        return room.getRecruiterEmail().equalsIgnoreCase(senderEmail) ? room.getJobSeekerEmail() : room.getRecruiterEmail();
    }

    private void touchRoom(ChatRoom room) {
        room.setLastMessageAt(LocalDateTime.now());
        chatRoomRepository.save(room);
    }

    private void publish(ChatRoom room, ChatMessage message) {
        ChatSocketEvent event = new ChatSocketEvent("MESSAGE", room.getId(), message.getSenderEmail(), message.getRecipientEmail(), message);
        realtimeService.sendToUser(room.getRecruiterEmail(), event);
        realtimeService.sendToUser(room.getJobSeekerEmail(), event);
    }

    private void validateFile(MultipartFile file) {
        if (file.isEmpty()) {
            throw new IllegalArgumentException("File is required");
        }
        if (file.getSize() > 5 * 1024 * 1024) {
            throw new IllegalArgumentException("Chat files must be under 5 MB");
        }
        String name = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase(Locale.ROOT);
        if (!(name.endsWith(".pdf") || name.endsWith(".docx") || name.endsWith(".png") || name.endsWith(".jpg") || name.endsWith(".jpeg") || name.endsWith(".txt"))) {
            throw new IllegalArgumentException("Only PDF, DOCX, images, or TXT files are supported");
        }
    }

    private String safeName(String value) {
        if (value == null || value.isBlank()) {
            return "file";
        }
        return value.replaceAll("[^a-zA-Z0-9._-]", "_");
    }
}
