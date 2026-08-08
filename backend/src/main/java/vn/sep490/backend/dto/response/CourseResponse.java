package vn.sep490.backend.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record CourseResponse(
    Long courseId,
    vn.sep490.backend.enums.CourseCategory category,
    String name,
    String description,
    String content,
    String duration,
    BigDecimal totalCost,
    String image,
    String note,
    String status,
    String editStatus,
    String rejectionNote,
    String deactivationReason,
    Long liveCourseId,
    String createdBy,
    String createdByName,
    String updatedBy,
    String updatedByName,
    LocalDateTime createdAt,
    LocalDateTime updatedAt,
    Integer version,
    List<CourseFeeBatchResponse> feeBatches,
    Long shadowDraftId,
    String shadowDraftStatus
) {
    public CourseResponse(
        Long courseId, vn.sep490.backend.enums.CourseCategory category, String name, String description, String content, String duration, BigDecimal totalCost,
        String image, String note, String status, String editStatus, String rejectionNote,
        Long liveCourseId, String createdBy, String createdByName, String updatedBy, String updatedByName,
        LocalDateTime createdAt, LocalDateTime updatedAt, Integer version,
        List<CourseFeeBatchResponse> feeBatches, Long shadowDraftId, String shadowDraftStatus
    ) {
        this(courseId, category, name, description, content, duration, totalCost, image, note, status, editStatus, rejectionNote, null, liveCourseId, createdBy, createdByName, updatedBy, updatedByName, createdAt, updatedAt, version, feeBatches, shadowDraftId, shadowDraftStatus);
    }
}
