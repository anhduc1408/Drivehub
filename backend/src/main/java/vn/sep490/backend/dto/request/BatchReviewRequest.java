package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/**
 * DTO cho Owner duyệt / từ chối lớp học.
 * BR-2: rejectionNote bắt buộc khi action = REJECT.
 * BR-3: version bắt buộc cho Optimistic Locking.
 */
public record BatchReviewRequest(
    @NotBlank(message = "Hành động là bắt buộc")
    String action, // "APPROVE" hoặc "REJECT"

    String rejectionNote,

    @NotNull(message = "Version là bắt buộc")
    Integer version
) {}
