package vn.sep490.backend.service;

import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.request.CreatePaymentRequest;
import vn.sep490.backend.dto.response.OfflineTransactionResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.PaymentResponse;
import vn.sep490.backend.dto.response.TransactionResponse;
import vn.sep490.backend.enums.PaymentMethod;
import vn.sep490.backend.enums.TransactionStatus;

import java.util.Map;

public interface PaymentService {
    PageResponse<TransactionResponse> getAllTransactions(
            Pageable pageable,
            String search,
            TransactionStatus status,
            PaymentMethod paymentMethod,
            java.time.LocalDateTime startDate,
            java.time.LocalDateTime endDate
    );
    PaymentResponse createPaymentLink(CreatePaymentRequest request);
    void processWebhook(Map<String, Object> webhookPayload);
    PaymentResponse getPaymentStatus(String orderCode);

    PageResponse<OfflineTransactionResponse> getPendingOfflinePayments(Pageable pageable);
    void approveOfflinePayment(Long transactionId);
    void rejectOfflinePayment(Long transactionId, String reason);
    void cancelPayment(String orderCode);
}

