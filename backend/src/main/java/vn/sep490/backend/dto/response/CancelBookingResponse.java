package vn.sep490.backend.dto.response;

import lombok.Builder;

@Builder
public record CancelBookingResponse(
    Long cancelRequestId,
    Long bookingId,
    String status,
    String message
) {
}
