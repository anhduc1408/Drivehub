// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\dto\request\ToggleBusyBatchRequest.java
package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record ToggleBusyBatchRequest(
    @NotNull(message = "Ngày không được để trống")
    LocalDate date,

    Integer timeSlot,

    @NotNull(message = "Phạm vi không được để trống")
    String scope, // HOUR, DAY, WEEK

    @NotNull(message = "Hành động không được để trống")
    String action // LOCK, UNLOCK
) {}
