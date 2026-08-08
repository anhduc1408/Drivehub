package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.Size;

public record CancelBookingRequest(
    @Size(max = 500, message = "Lý do hủy lịch không được vượt quá 500 ký tự")
    String reason
) {
}
