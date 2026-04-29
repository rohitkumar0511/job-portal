package com.jobportal.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobportal.model.ChatSocketEvent;
import org.springframework.stereotype.Service;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import java.io.IOException;
import java.net.URI;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class ChatRealtimeService {
    private final Map<String, Set<WebSocketSession>> sessionsByEmail = new ConcurrentHashMap<>();
    private final ObjectMapper objectMapper;

    public ChatRealtimeService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public void register(WebSocketSession session) {
        String email = extractEmail(session.getUri());
        if (email == null || email.isBlank()) {
            return;
        }
        session.getAttributes().put("email", email);
        sessionsByEmail.computeIfAbsent(email.toLowerCase(), key -> ConcurrentHashMap.newKeySet()).add(session);
        broadcastPresence(email, true);
    }

    public void unregister(WebSocketSession session) {
        Object value = session.getAttributes().get("email");
        if (!(value instanceof String email)) {
            return;
        }
        Set<WebSocketSession> sessions = sessionsByEmail.get(email.toLowerCase());
        if (sessions != null) {
            sessions.remove(session);
            if (sessions.isEmpty()) {
                sessionsByEmail.remove(email.toLowerCase());
                broadcastPresence(email, false);
            }
        }
    }

    public boolean isOnline(String email) {
        return email != null && sessionsByEmail.containsKey(email.toLowerCase());
    }

    public void sendToUser(String email, ChatSocketEvent event) {
        Set<WebSocketSession> sessions = sessionsByEmail.get(email.toLowerCase());
        if (sessions == null) {
            return;
        }
        try {
            TextMessage message = new TextMessage(objectMapper.writeValueAsString(event));
            for (WebSocketSession session : sessions) {
                if (session.isOpen()) {
                    session.sendMessage(message);
                }
            }
        } catch (IOException ignored) {
            // Transient websocket failures should not break persistence.
        }
    }

    public void sendTyping(String recipientEmail, Long roomId, String senderEmail) {
        sendToUser(recipientEmail, new ChatSocketEvent("TYPING", roomId, senderEmail, recipientEmail, null));
    }

    private void broadcastPresence(String email, boolean online) {
        ChatSocketEvent event = new ChatSocketEvent("PRESENCE", null, email, null, Map.of("online", online));
        sessionsByEmail.keySet().forEach(user -> sendToUser(user, event));
    }

    private String extractEmail(URI uri) {
        if (uri == null || uri.getQuery() == null) {
            return null;
        }
        for (String item : uri.getQuery().split("&")) {
            String[] parts = item.split("=", 2);
            if (parts.length == 2 && parts[0].equals("email")) {
                return parts[1].replace("%40", "@");
            }
        }
        return null;
    }
}
