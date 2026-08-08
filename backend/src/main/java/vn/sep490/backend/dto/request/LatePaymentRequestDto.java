// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\dto\request\LatePaymentRequestDto.java
package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record LatePaymentRequestDto(
    @NotNull(message = "Mã kỳ hạn học phí không được để trống")
    Long planId,

    @NotNull(message = "Hạn thanh toán mới không được để trống")
    @Future(message = "Hạn thanh toán mới phải ở tương lai")
    LocalDate expectedPayDate,

    @NotBlank(message = "Lý do gia hạn không được để trống")
    @Size(min = 10, max = 1000, message = "Lý do phải có độ dài từ 10 đến 1000 ký tự")
    String reason
) {}
