package vn.sep490.backend.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record TuitionResponse(
    BigDecimal totalTuition,
    BigDecimal amountPaid,
    BigDecimal remainingDebt,
    LocalDate nearestDueDate,
    Boolean isOverdue,
    Boolean isPaymentPending,
    List<TuitionDetailResponse> details
) {
}
