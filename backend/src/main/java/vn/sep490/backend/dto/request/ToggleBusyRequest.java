// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\dto\request\ToggleBusyRequest.java
package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record ToggleBusyRequest(
    @NotNull(message = "Ngày không được để trống")
    LocalDate date,

    @Min(value = 1, message = "Ca học bắt đầu từ ca 1")
    @Max(value = 11, message = "Ca học tối đa là ca 11")
    int timeSlot,

    @Size(max = 1000, message = "Lý do không được vượt quá 1000 ký tự")
    String reason,

    String evidenceUrl
) {}
