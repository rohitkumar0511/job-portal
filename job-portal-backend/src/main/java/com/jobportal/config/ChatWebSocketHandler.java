package com.jobportal.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobportal.model.ChatSocketEvent;
import com.jobportal.service.ChatRealtimeService;
import com.jobportal.service.ChatService;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

@Component
public class ChatWebSocketHandler extends TextWebSocketHandler {
    private final ChatRealtimeService realtimeService;
    private final ChatService chatService;
    private final ObjectMapper objectMapper;

    public ChatWebSocketHandler(ChatRealtimeService realtimeService, ChatService chatService, ObjectMapper objectMapper) {
        this.realtimeService = realtimeService;
        this.chatService = chatService;
        this.objectMapper = objectMapper;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        realtimeService.register(session);
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        ChatSocketEvent event = objectMapper.readValue(message.getPayload(), ChatSocketEvent.class);
        if (!"TYPING".equals(event.type()) || event.roomId() == null || event.senderEmail() == null) {
            return;
        }
        chatService.findRoom(event.roomId()).ifPresent(room -> {
            if (!chatService.canAccess(room.getId(), event.senderEmail())) {
                return;
            }
            String recipient = room.getRecruiterEmail().equalsIgnoreCase(event.senderEmail())
                    ? room.getJobSeekerEmail()
                    : room.getRecruiterEmail();
            realtimeService.sendTyping(recipient, event.roomId(), event.senderEmail());
        });
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        realtimeService.unregister(session);
    }
}
