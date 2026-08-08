package vn.sep490.backend.dto.response;

import java.time.LocalDateTime;

public record ComplaintResponseDto(
    Long complaintRequestId,
    String submitterName,
    String submitterRole,
    String title,
    String content,
    String evidenceImage,
    String status,
    String notes,
    Integer version,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {}
