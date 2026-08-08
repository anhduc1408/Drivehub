package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CourseReviewRequest(
    @NotNull(message = "Action is mandatory (APPROVE or REJECT)")
    String action,

    @Size(max = 1000, message = "Rejection note must be less than 1000 characters")
    String rejectionNote,

    @NotNull(message = "Version is mandatory for optimistic locking")
    Long version
) {}
