package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record CreatePaymentRequest(
    @NotNull(message = "PAYMENT_PLAN_NOT_FOUND")
    Long registrationFeePlanId,
    
    BigDecimal amount,
    
    String description
) {}
