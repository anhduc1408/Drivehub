package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ReportLateRequest(
    @NotNull(message = "Vui lòng nhập số phút muộn")
    @Min(value = 5, message = "Thời gian muộn tối thiểu là 5 phút")
    @Max(value = 120, message = "Thời gian muộn tối đa là 120 phút")
    Integer lateMinutes,

    @Size(max = 500, message = "Lý do báo muộn không vượt quá 500 ký tự")
    String reason
) {}
