// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\dto\response\LatePaymentResponseDto.java
package vn.sep490.backend.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record LatePaymentResponseDto(
    Long latePaymentRequestId,
    String learnerName,
    String feePlanName,
    BigDecimal feePlanAmount,
    LocalDate originalDueDate,
    LocalDate expectedPayDate,
    String reason,
    String status,
    LocalDateTime createdAt,
    String rejectReason
) {}
