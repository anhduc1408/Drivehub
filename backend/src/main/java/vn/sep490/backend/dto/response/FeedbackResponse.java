package vn.sep490.backend.dto.response;

import java.time.LocalDateTime;

public record FeedbackResponse(
    Long feedbackId,
    Long bookingId,
    int learnerId,
    String learnerName,
    int instructorId,
    String instructorName,
    Integer rating,
    String comment,
    LocalDateTime createdAt
) {}
