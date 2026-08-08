package vn.sep490.backend.dto.response;

import java.math.BigDecimal;

public record PaymentResponse(
    Long transactionId,
    String orderCode,
    BigDecimal amount,
    String checkoutUrl,
    String status
) {}
