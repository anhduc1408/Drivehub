// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\dto\request\RejectSwapRequestDto.java
package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RejectSwapRequestDto(
    @NotBlank(message = "Lý do từ chối không được để trống")
    @Size(max = 255, message = "Lý do từ chối không được vượt quá 255 ký tự")
    String reason
) {}
