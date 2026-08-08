package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Builder;

@Builder
public record RejectCancelRequest(
    @NotBlank(message = "REJECT_REASON_REQUIRED")
    String reason
) {}
