package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record FeedbackRequest(
    @NotNull(message = "BOOKING_ID_REQUIRED")
    Long bookingId,

    @NotNull(message = "RATING_REQUIRED")
    @Min(value = 1, message = "RATING_MIN_1")
    @Max(value = 5, message = "RATING_MAX_5")
    Integer rating,

    @Size(max = 255, message = "COMMENT_TOO_LONG")
    String comment
) {}
