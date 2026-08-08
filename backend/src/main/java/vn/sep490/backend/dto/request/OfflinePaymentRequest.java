package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class OfflinePaymentRequest {
    @NotBlank(message = "Ảnh minh chứng không được để trống")
    private String evident;
}
