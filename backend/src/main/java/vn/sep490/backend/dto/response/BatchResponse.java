package vn.sep490.backend.dto.response;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Response DTO cho Batch (Lớp học).
 * Chứa tất cả thông tin hiển thị trên grid và detail view.
 */
public record BatchResponse(
    Long batchId,
    String name,
    Long courseId,
    String courseName,
    Long examLocationId,
    String examLocationName,
    Integer capacity,
    Integer currentLearners,
    LocalDate startDate,
    LocalDate endDate,
    String note,
    String status,
    String rejectionNote,
    boolean hasPendingUpdate,
    String createdBy,
    String createdByName,
    String updatedBy,
    String updatedByName,
    LocalDateTime createdAt,
    LocalDateTime updatedAt,
    Integer version
) {}
