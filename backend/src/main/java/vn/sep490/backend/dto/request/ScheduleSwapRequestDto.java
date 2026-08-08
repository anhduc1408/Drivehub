// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\dto\request\ScheduleSwapRequestDto.java
package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record ScheduleSwapRequestDto(
    @NotNull(message = "Mã giảng viên nhận không được để trống")
    Integer receiverId,

    @NotBlank(message = "Loại đổi lịch không được để trống")
    String swapType,

    @NotNull(message = "Ngày đổi không được để trống")
    LocalDate targetDate,

    Integer timeSlot,

    @Size(max = 255, message = "Ghi chú không được vượt quá 255 ký tự")
    String note
) {}
