// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\dto\request\RejectLatePaymentRequestDto.java
package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RejectLatePaymentRequestDto(
    @NotBlank(message = "Lý do từ chối không được để trống")
    @Size(min = 5, max = 500, message = "Lý do từ chối phải từ 5 đến 500 ký tự")
    String rejectReason
) {}
