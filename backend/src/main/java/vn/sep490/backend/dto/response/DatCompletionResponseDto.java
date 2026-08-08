// c:/Code/DoAn/backend/src/main/java/vn/sep490/backend/dto/response/DatCompletionResponseDto.java
package vn.sep490.backend.dto.response;

import java.time.LocalDateTime;

public record DatCompletionResponseDto(
    Long datCompletionRequestId,
    Integer instructorId,
    String instructorName,
    Integer learnerId,
    String learnerName,
    String learnerEmail,
    String learnerPhone,
    Long registrationId,
    String courseName,
    String status,
    String reviewedByName,
    LocalDateTime approvedAt,
    String note,
    String rejectReason,
    LocalDateTime createdAt
) {}
