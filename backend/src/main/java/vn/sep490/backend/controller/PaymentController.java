package vn.sep490.backend.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.CreatePaymentRequest;
import vn.sep490.backend.dto.request.RejectOfflinePaymentRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.OfflineTransactionResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.PaymentResponse;
import vn.sep490.backend.dto.response.TransactionResponse;
import vn.sep490.backend.enums.PaymentMethod;
import vn.sep490.backend.enums.TransactionStatus;
import vn.sep490.backend.service.PaymentService;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Payments")
public class PaymentController {

    private final PaymentService paymentService;
    private final ObjectMapper objectMapper;

    @Operation(summary = "Tạo link thanh toán qua cổng PayOS")
    @PostMapping("/create")
    public ApiResponse<PaymentResponse> createPaymentLink(@RequestBody @Valid CreatePaymentRequest request) {
        PaymentResponse response = paymentService.createPaymentLink(request);
        return ApiResponse.<PaymentResponse>builder()
                .result(response)
                .build();
    }

    @Operation(summary = "Kiểm tra trạng thái thanh toán hiện tại của giao dịch")
    @GetMapping("/status/{orderCode}")
    public ApiResponse<PaymentResponse> getPaymentStatus(@PathVariable String orderCode) {
        PaymentResponse response = paymentService.getPaymentStatus(orderCode);
        return ApiResponse.<PaymentResponse>builder()
                .result(response)
                .build();
    }

    @Operation(summary = "Nhận Webhook callback từ PayOS")
    @PostMapping("/webhook")
    public ObjectNode handlePayOSWebhook(@RequestBody ObjectNode webhookBody) {
        log.info("Received Webhook from PayOS: {}", webhookBody.toString());
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> payload = objectMapper.convertValue(webhookBody, new com.fasterxml.jackson.core.type.TypeReference<Map<String, Object>>() {});
            paymentService.processWebhook(payload);
            return webhookBody.put("success", true);
        } catch (Exception e) {
            log.error("Security or processing error in PayOS Webhook", e);
            return webhookBody.put("success", false);
        }
    }

    @Operation(summary = "Lấy danh sách tất cả các giao dịch (Yêu cầu MANAGER)")
    @GetMapping("/transactions")
    public ApiResponse<PageResponse<TransactionResponse>> getAllTransactions(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) TransactionStatus status,
            @RequestParam(required = false) PaymentMethod paymentMethod,
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) java.time.LocalDate startDate,
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) java.time.LocalDate endDate,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String direction) {
        Sort.Direction dir = "asc".equalsIgnoreCase(direction) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(page - 1, size, Sort.by(dir, sortBy));
        
        java.time.LocalDateTime startDateTime = startDate != null ? startDate.atStartOfDay() : null;
        java.time.LocalDateTime endDateTime = endDate != null ? endDate.atTime(java.time.LocalTime.MAX) : null;
        
        PageResponse<TransactionResponse> response = paymentService.getAllTransactions(pageable, search, status, paymentMethod, startDateTime, endDateTime);
        return ApiResponse.<PageResponse<TransactionResponse>>builder()
                .result(response)
                .success(true)
                .build();
    }

    @Operation(summary = "Lấy danh sách các giao dịch offline đang chờ duyệt (Yêu cầu MANAGER)")
    @GetMapping("/offline/pending")
    public ApiResponse<PageResponse<OfflineTransactionResponse>> getPendingOfflinePayments(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String direction) {
        Sort.Direction dir = "asc".equalsIgnoreCase(direction) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(page - 1, size, Sort.by(dir, sortBy));
        PageResponse<OfflineTransactionResponse> response = paymentService.getPendingOfflinePayments(pageable);
        return ApiResponse.<PageResponse<OfflineTransactionResponse>>builder()
                .result(response)
                .success(true)
                .build();
    }

    @Operation(summary = "Duyệt giao dịch nộp tiền offline (Yêu cầu MANAGER)")
    @PostMapping("/offline/{transactionId}/approve")
    public ApiResponse<Void> approveOfflinePayment(@PathVariable Long transactionId) {
        paymentService.approveOfflinePayment(transactionId);
        return ApiResponse.<Void>builder()
                .success(true)
                .message("Duyệt thanh toán thành công.")
                .build();
    }

    @Operation(summary = "Từ chối giao dịch nộp tiền offline và gửi email lý do (Yêu cầu MANAGER)")
    @PostMapping("/offline/{transactionId}/reject")
    public ApiResponse<Void> rejectOfflinePayment(
            @PathVariable Long transactionId,
            @RequestBody @Valid RejectOfflinePaymentRequest request) {
        paymentService.rejectOfflinePayment(transactionId, request.reason());
        return ApiResponse.<Void>builder()
                .success(true)
                .message("Đã từ chối thanh toán và gửi email cho học viên.")
                .build();
    }

    @Operation(summary = "Hủy giao dịch thanh toán trực tuyến (PayOS)")
    @PostMapping("/cancel/{orderCode}")
    public ApiResponse<Void> cancelPayment(@PathVariable String orderCode) {
        paymentService.cancelPayment(orderCode);
        return ApiResponse.<Void>builder()
                .success(true)
                .message("Đã hủy giao dịch thanh toán.")
                .build();
    }
}

