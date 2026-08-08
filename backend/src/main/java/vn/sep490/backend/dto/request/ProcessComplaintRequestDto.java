package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.Size;

public record ProcessComplaintRequestDto(
    @Size(max = 200, message = "Ghi chú không được vượt quá 200 ký tự")
    String notes,
    Integer version
) {}
