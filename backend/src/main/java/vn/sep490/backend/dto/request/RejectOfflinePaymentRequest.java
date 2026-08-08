// c:/Code/DoAn/backend/src/main/java/vn/sep490/backend/dto/request/RejectOfflinePaymentRequest.java
package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RejectOfflinePaymentRequest(
    @NotBlank(message = "Lý do từ chối không được để trống")
    @Size(max = 500, message = "Lý do từ chối không vượt quá 500 ký tự")
    String reason
) {}
