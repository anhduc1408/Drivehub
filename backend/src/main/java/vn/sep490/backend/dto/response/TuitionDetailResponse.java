package vn.sep490.backend.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

public record TuitionDetailResponse(
        Long registrationFeePlanId,
        String paymentRound,
        String description,
        LocalDate paymentDate,
        BigDecimal amount,
        String status,
        String transactionCode,
        Boolean isOverdue,
        Integer submission) {
}
