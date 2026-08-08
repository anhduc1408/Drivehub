package vn.sep490.backend.dto.response;

import java.time.LocalDateTime;

public record ExamLocationResponse(
    Long examLocationId,
    String name,
    String address,
    String googleMapUrl,
    String image,
    String status,
    LocalDateTime createdAt,
    LocalDateTime updatedAt,
    String createdBy,
    String updatedBy,
    Boolean isActive
) {}
