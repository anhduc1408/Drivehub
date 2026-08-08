package vn.sep490.backend.dto.response;

import lombok.Builder;
import java.time.LocalDate;

@Builder
public record CancelRequestResponse(
    Long cancelRequestId,
    Long bookingId,
    Integer learnerId,
    String learnerName,
    String learnerAvatar,
    String courseName,
    LocalDate bookingDate,
    int timeSlot,
    String status,
    String reason
) {}
