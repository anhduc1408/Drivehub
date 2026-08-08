// c:/Code/DoAn/backend/src/main/java/vn/sep490/backend/dto/response/TransactionResponse.java
package vn.sep490.backend.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TransactionResponse(
    Long transactionId,
    String orderCode,
    BigDecimal amount,
    String orderInfo,
    String transferContent,
    String status,
    String paymentMethod,
    String providerTransactionId,
    String checkoutUrl,
    LocalDateTime paidAt,
    String learnerName,
    String learnerEmail,
    String learnerPhone,
    String courseName,
    String feePlanName,
    LocalDateTime createdAt
) {}
