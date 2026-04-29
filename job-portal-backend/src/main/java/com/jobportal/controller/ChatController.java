package com.jobportal.controller;

import com.jobportal.model.ChatMessage;
import com.jobportal.model.ChatMessageRequest;
import com.jobportal.model.ChatRoom;
import com.jobportal.service.ChatService;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

@RestController
@RequestMapping("/api/chat")
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
public class ChatController {
    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @PostMapping("/rooms/from-application/{applicationId}")
    public ResponseEntity<?> createRoom(@PathVariable Long applicationId) {
        return chatService.createRoomForApplication(applicationId)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.badRequest().body("Chat unlocks only after application is accepted"));
    }

    @GetMapping("/rooms")
    public List<ChatRoom> rooms(@RequestParam String userEmail) {
        return chatService.rooms(userEmail);
    }

    @GetMapping("/rooms/{roomId}/messages")
    public ResponseEntity<?> messages(@PathVariable Long roomId, @RequestParam String userEmail) {
        try {
            return ResponseEntity.ok(chatService.messages(roomId, userEmail));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @PostMapping("/rooms/{roomId}/messages")
    public ResponseEntity<?> send(@PathVariable Long roomId, @RequestBody ChatMessageRequest request) {
        try {
            return ResponseEntity.ok(chatService.sendMessage(roomId, request.senderEmail(), request.content()));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @PostMapping(value = "/rooms/{roomId}/files", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> upload(@PathVariable Long roomId,
                                    @RequestParam String senderEmail,
                                    @RequestPart("file") MultipartFile file) {
        try {
            return ResponseEntity.ok(chatService.sendFile(roomId, senderEmail, file));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @GetMapping("/rooms/{roomId}/unread")
    public long unread(@PathVariable Long roomId, @RequestParam String userEmail) {
        return chatService.unreadCount(roomId, userEmail);
    }

    @GetMapping("/files/{fileName}")
    public ResponseEntity<Resource> file(@PathVariable String fileName) throws Exception {
        Path path = chatService.filePath(fileName);
        Resource resource = new FileSystemResource(path);
        String contentType = Files.probeContentType(path);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + path.getFileName() + "\"")
                .contentType(MediaType.parseMediaType(contentType == null ? "application/octet-stream" : contentType))
                .body(resource);
    }
}
