package com.jobportal.model;

public record ChatSocketEvent(String type, Long roomId, String senderEmail, String recipientEmail, Object payload) {
}
