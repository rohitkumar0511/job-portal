package com.jobportal.model;

import java.util.List;

public record TestQuestion(String id, String question, List<String> options) {
}
