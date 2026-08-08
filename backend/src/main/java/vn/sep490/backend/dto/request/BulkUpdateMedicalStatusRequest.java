// d:\SE_GRA_ELE\drivehub\backend\src\main\java\vn\sep490\backend\dto\request\BulkUpdateMedicalStatusRequest.java
package vn.sep490.backend.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Request DTO for UC-61: Bulk update health checkup medical status.
 */
public record BulkUpdateMedicalStatusRequest(
        @NotBlank(message = "Idempotency key là bắt buộc")
        String idempotencyKey,

        @NotEmpty(message = "Danh sách cập nhật không được rỗng")
        @Valid
        List<StatusUpdateItem> updates
) {

    public record StatusUpdateItem(
            @NotNull(message = "enrollmentId là bắt buộc")
            Long enrollmentId,

            @NotBlank(message = "Trạng thái mới là bắt buộc")
            String newStatus, // PENDING or VERIFIED

            @NotNull(message = "updatedAt là bắt buộc để kiểm tra xung đột")
            LocalDateTime updatedAt // Optimistic lock timestamp
    ) {}
}
