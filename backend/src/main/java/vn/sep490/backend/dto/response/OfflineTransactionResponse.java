// c:/Code/DoAn/backend/src/main/java/vn/sep490/backend/dto/response/OfflineTransactionResponse.java
package vn.sep490.backend.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record OfflineTransactionResponse(
    Long transactionId,
    String orderCode,
    BigDecimal amount,
    String orderInfo,
    String transferContent,
    String status,
    String paymentMethod,
    String checkoutUrl,
    String learnerName,
    String learnerEmail,
    String feePlanName,
    LocalDateTime createdAt
) {}
