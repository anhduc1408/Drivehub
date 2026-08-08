package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.fasterxml.jackson.databind.ObjectMapper;
import vn.sep490.backend.dto.request.CreatePaymentRequest;
import vn.sep490.backend.dto.response.OfflineTransactionResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.PaymentResponse;
import vn.sep490.backend.dto.response.TransactionResponse;
import vn.sep490.backend.entity.RegistrationFeePlan;
import vn.sep490.backend.entity.Transaction;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.enums.PaymentMethod;
import vn.sep490.backend.enums.RegistrationStatus;
import vn.sep490.backend.enums.TransactionStatus;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.TuitionMapper;
import vn.sep490.backend.repository.RegistrationFeePlanRepository;
import vn.sep490.backend.repository.TransactionRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.service.EmailService;
import vn.sep490.backend.service.PayOSService;
import vn.sep490.backend.service.PaymentService;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentServiceImpl implements PaymentService {

    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;
    private final RegistrationFeePlanRepository registrationFeePlanRepository;
    private final PayOSService payOSService;
    private final EmailService emailService;
    private final TuitionMapper tuitionMapper;
    private final vn.sep490.backend.service.EnrollmentService enrollmentService;
    private final com.fasterxml.jackson.databind.ObjectMapper objectMapper;

    @Override
    @Transactional
    public PaymentResponse createPaymentLink(CreatePaymentRequest request) {
        // 1. Get current user
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User learner = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        // 2. Get Fee Plan
        RegistrationFeePlan feePlan = registrationFeePlanRepository.findByIdForUpdate(request.registrationFeePlanId())
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_PLAN_NOT_FOUND));

        if (Boolean.TRUE.equals(feePlan.getPaymented())) {
            throw new AppException(ErrorCode.PAYMENT_ALREADY_PAID);
        }

        boolean hasActiveTransaction = transactionRepository
                .existsByRegistrationFeePlan_RegistrationFeePlanIdAndStatusIn(
                        request.registrationFeePlanId(),
                        java.util.List.of(
                                TransactionStatus.PENDING,
                                TransactionStatus.PENDING_PAYMENT,
                                TransactionStatus.SUCCESS,
                                TransactionStatus.PAID,
                                TransactionStatus.PAID_LATE,
                                TransactionStatus.PAID_LATE_CONFLICT
                        ));
        if (hasActiveTransaction) {
            throw new AppException(ErrorCode.TRANSACTION_ALREADY_PROCESSED);
        }

        // Check payment sequence: previous installments must be paid first
        if (feePlan.getSubmission() != null) {
            java.util.List<RegistrationFeePlan> siblingPlans = registrationFeePlanRepository
                    .findByEnrollment_EnrollmentIdOrderBySubmissionAsc(
                            feePlan.getEnrollment().getEnrollmentId());
            for (RegistrationFeePlan plan : siblingPlans) {
                if (plan.getSubmission() != null && plan.getSubmission() < feePlan.getSubmission()
                        && !Boolean.TRUE.equals(plan.getPaymented())) {
                    throw new AppException(ErrorCode.UNPAID_PREVIOUS_INSTALLMENT);
                }
            }
        }

        // 3. Determine amount
        BigDecimal amount = request.amount() != null ? request.amount() : feePlan.getBalanceDue();
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            amount = feePlan.getAmount();
        }

        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new AppException(ErrorCode.INVALID_KEY);
        }

        // 4. Generate orderCode
        String timeSuffix = String.valueOf(System.currentTimeMillis());
        timeSuffix = timeSuffix.substring(timeSuffix.length() - 5);
        long orderCode = Long.parseLong(feePlan.getRegistrationFeePlanId() + timeSuffix);

        // 5. Create transaction record (PENDING)
        String description = request.description() != null ? request.description()
                : "Hoc phi ky " + feePlan.getRegistrationFeePlanId();

        Transaction transaction = Transaction.builder()
                .orderCode(String.valueOf(orderCode))
                .category(feePlan.getEnrollment().getCategory())
                .amount(amount)
                .orderInfo(description)
                .transferContent("DH" + orderCode)
                .enrollment(feePlan.getEnrollment())
                .registrationFeePlan(feePlan)
                .learner(learner)
                .paymentMethod(PaymentMethod.PAYOS)
                .status(TransactionStatus.PENDING_PAYMENT)
                .build();

        transaction = transactionRepository.save(transaction);

        try {
            // 6. Call PayOS API
            Map<String, Object> payOSData = payOSService.createPaymentLink(orderCode, amount.intValue(), description);

            String checkoutUrl = (String) payOSData.get("checkoutUrl");
            String paymentLinkId = (String) payOSData.get("paymentLinkId");

            // 7. Update transaction with checkout info
            transaction.setCheckoutUrl(checkoutUrl);
            transaction.setProviderTransactionId(paymentLinkId);
            transactionRepository.save(transaction);

            log.info("Created PayOS payment link for transaction ID: {}, OrderCode: {}", transaction.getTransactionId(),
                    orderCode);

            return new PaymentResponse(
                    transaction.getTransactionId(),
                    transaction.getOrderCode(),
                    transaction.getAmount(),
                    transaction.getCheckoutUrl(),
                    transaction.getStatus().name());

        } catch (AppException e) {
            throw e;
        } catch (Exception e) {
            log.error("Error creating payment link with PayOS", e);
            throw new AppException(ErrorCode.PAYOS_CONNECTION_ERROR);
        }
    }

    @Override
    @Transactional
    public void processWebhook(Map<String, Object> webhookPayload) {
        try {
            // Verify signature
            if (!payOSService.verifyWebhookSignature(webhookPayload)) {
                throw new AppException(ErrorCode.PAYOS_SIGNATURE_INVALID);
            }

            @SuppressWarnings("unchecked")
            Map<String, Object> data = (Map<String, Object>) webhookPayload.get("data");
            String code = String.valueOf(data.get("code"));
            String orderCode = String.valueOf(data.get("orderCode"));

            Transaction transaction = transactionRepository.findByOrderCode(orderCode)
                    .orElseThrow(() -> new AppException(ErrorCode.TRANSACTION_NOT_FOUND));

            // Convert raw payload to JSON string
            String rawJson = objectMapper.writeValueAsString(webhookPayload);
            transaction.setRawPayload(rawJson);

            if ("00".equals(code)) {
                if (transaction.getStatus() == TransactionStatus.CANCELED) {
                    // Late Webhook
                    transaction.setStatus(TransactionStatus.PAID_LATE);
                    transaction.setPaidAt(LocalDateTime.now());

                    if (transaction.getEnrollment() == null) {
                        enrollmentService.confirmEnrollment(transaction, true);
                    } else {
                        // Regular fee plan late payment
                        RegistrationFeePlan feePlan = transaction.getRegistrationFeePlan();
                        if (feePlan != null) {
                            feePlan.setPaymented(true);
                            feePlan.setBalanceDue(BigDecimal.ZERO);
                            registrationFeePlanRepository.save(feePlan);
                        }
                    }
                    log.warn("Late payment received and flagged PAID_LATE for orderCode: {}", orderCode);
                } else if (transaction.getStatus() == TransactionStatus.PENDING_PAYMENT) {
                    transaction.setStatus(TransactionStatus.PAID);
                    transaction.setPaidAt(LocalDateTime.now());

                    if (transaction.getEnrollment() == null) {
                        // First-time enrollment
                        enrollmentService.confirmEnrollment(transaction, false);
                    } else {
                        // Regular fee plan
                        RegistrationFeePlan feePlan = transaction.getRegistrationFeePlan();
                        if (feePlan != null) {
                            feePlan.setPaymented(true);
                            feePlan.setBalanceDue(BigDecimal.ZERO);
                            registrationFeePlanRepository.save(feePlan);
                        }
                    }
                    log.info("Payment successful for orderCode: {}", orderCode);
                }
            } else {
                if (transaction.getStatus() == TransactionStatus.PENDING_PAYMENT) {
                    transaction.setStatus(TransactionStatus.CANCELED);
                    log.warn("Payment failed or cancelled for orderCode: {}, code: {}", orderCode, code);
                }
            }
            transactionRepository.save(transaction);
        } catch (AppException e) {
            throw e;
        } catch (Exception e) {
            log.error("Error processing PayOS Webhook: {}", e.getMessage(), e);
            throw new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION);
        }
    }

    @Override
    @Transactional
    public PaymentResponse getPaymentStatus(String orderCode) {
        Transaction transaction = transactionRepository.findByOrderCode(orderCode)
                .orElseThrow(() -> new AppException(ErrorCode.TRANSACTION_NOT_FOUND));

        if (transaction.getStatus() == TransactionStatus.PENDING || transaction.getStatus() == TransactionStatus.PENDING_PAYMENT) {
            try {
                Map<String, Object> payOSData = payOSService.getPaymentLinkInformation(Long.parseLong(orderCode));
                String payOSStatus = (String) payOSData.get("status");

                if ("PAID".equals(payOSStatus)) {
                    transaction.setStatus(TransactionStatus.PAID);
                    transaction.setPaidAt(LocalDateTime.now());

                    RegistrationFeePlan feePlan = transaction.getRegistrationFeePlan();
                    if (feePlan != null) {
                        feePlan.setPaymented(true);
                        feePlan.setBalanceDue(BigDecimal.ZERO);
                        feePlan.setStatus(RegistrationStatus.APPROVED);
                        registrationFeePlanRepository.save(feePlan);
                    }
                    transactionRepository.save(transaction);
                    log.info("Updated transaction {} status to PAID via getPaymentStatus check", orderCode);
                } else if ("CANCELLED".equals(payOSStatus) || "EXPIRED".equals(payOSStatus)) {
                    transaction.setStatus(TransactionStatus.CANCELED);
                    transactionRepository.save(transaction);
                    log.info("Updated transaction {} status to CANCELED via getPaymentStatus check (PayOS status: {})",
                            orderCode, payOSStatus);
                }
            } catch (Exception e) {
                log.error("Error checking PayOS status for orderCode: {}", orderCode, e);
            }
        }

        return new PaymentResponse(
                transaction.getTransactionId(),
                transaction.getOrderCode(),
                transaction.getAmount(),
                transaction.getCheckoutUrl(),
                transaction.getStatus().name());
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('MANAGER')")
    public PageResponse<TransactionResponse> getAllTransactions(
            Pageable pageable,
            String search,
            TransactionStatus status,
            PaymentMethod paymentMethod,
            java.time.LocalDateTime startDate,
            java.time.LocalDateTime endDate) {
        log.info("Fetching all transactions for manager search: {}, status: {}, method: {}, startDate: {}, endDate: {}",
                search, status, paymentMethod, startDate, endDate);

        // Clean up empty string inputs to be null for repository query
        String searchParam = (search != null && !search.trim().isEmpty()) ? search.trim() : null;

        java.util.List<TransactionStatus> statusList = null;
        if (status != null) {
            statusList = switch (status) {
                case SUCCESS -> java.util.List.of(TransactionStatus.SUCCESS, TransactionStatus.PAID, TransactionStatus.PAID_LATE, TransactionStatus.PAID_LATE_CONFLICT);
                case FAILED -> java.util.List.of(TransactionStatus.FAILED, TransactionStatus.CANCELED);
                case PENDING -> java.util.List.of(TransactionStatus.PENDING, TransactionStatus.PENDING_PAYMENT);
                default -> java.util.List.of(status);
            };
        } else {
            statusList = java.util.Arrays.asList(TransactionStatus.values());
        }

        Page<Transaction> page = transactionRepository.searchTransactions(
                searchParam, statusList, paymentMethod, startDate, endDate, pageable);

        PageResponse<TransactionResponse> response = new PageResponse<>();
        response.setPageNumber(page.getNumber() + 1);
        response.setPageSize(page.getSize());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setData(page.getContent().stream()
                .map(tuitionMapper::toTransactionResponse)
                .collect(Collectors.toList()));
        return response;
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('MANAGER')")
    public PageResponse<OfflineTransactionResponse> getPendingOfflinePayments(Pageable pageable) {
        log.info("Fetching pending offline payments");
        Page<Transaction> page = transactionRepository.findByStatusAndPaymentMethod(
                TransactionStatus.PENDING_PAYMENT, PaymentMethod.CASH, pageable);
        PageResponse<OfflineTransactionResponse> response = new PageResponse<>();
        response.setPageNumber(page.getNumber() + 1);
        response.setPageSize(page.getSize());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setData(page.getContent().stream()
                .map(tuitionMapper::toOfflineTransactionResponse)
                .collect(Collectors.toList()));
        return response;
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('MANAGER')")
    public void approveOfflinePayment(Long transactionId) {
        log.info("Approving offline payment transaction ID: {}", transactionId);
        Transaction transaction = transactionRepository.findById(transactionId)
                .orElseThrow(() -> new AppException(ErrorCode.TRANSACTION_NOT_FOUND));

        if (transaction.getStatus() != TransactionStatus.PENDING_PAYMENT) {
            throw new AppException(ErrorCode.TRANSACTION_ALREADY_PROCESSED);
        }

        transaction.setStatus(TransactionStatus.PAID);
        transaction.setPaidAt(LocalDateTime.now());
        transactionRepository.save(transaction);

        if (transaction.getEnrollment() == null) {
            enrollmentService.confirmEnrollment(transaction, false);
        } else {
            RegistrationFeePlan feePlan = transaction.getRegistrationFeePlan();
            if (feePlan != null) {
                feePlan.setPaymented(true);
                feePlan.setBalanceDue(BigDecimal.ZERO);
                feePlan.setStatus(RegistrationStatus.APPROVED);
                registrationFeePlanRepository.save(feePlan);
            }
        }
        log.info("Approved transaction ID: {}", transactionId);
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('MANAGER')")
    public void rejectOfflinePayment(Long transactionId, String reason) {
        log.info("Rejecting offline payment transaction ID: {}, reason: {}", transactionId, reason);
        Transaction transaction = transactionRepository.findById(transactionId)
                .orElseThrow(() -> new AppException(ErrorCode.TRANSACTION_NOT_FOUND));

        if (transaction.getStatus() != TransactionStatus.PENDING_PAYMENT) {
            throw new AppException(ErrorCode.TRANSACTION_ALREADY_PROCESSED);
        }

        transaction.setStatus(TransactionStatus.CANCELED);
        transactionRepository.save(transaction);

        // Send email to learner
        if (transaction.getLearner() != null) {
            String toEmail = transaction.getLearner().getEmail();
            String learnerName = transaction.getLearner().getFullName();
            if (learnerName == null) {
                learnerName = transaction.getLearner().getEmail();
            }
            String feePlanName = transaction.getRegistrationFeePlan() != null
                    ? transaction.getRegistrationFeePlan().getName()
                    : "Đợt nộp tiền";
            emailService.sendPaymentRejectionEmail(toEmail, learnerName, feePlanName, reason);
        }
        log.info("Rejected transaction ID: {}", transactionId);
    }

    @Override
    @Transactional
    public void cancelPayment(String orderCode) {
        log.info("Cancelling payment transaction for orderCode: {}", orderCode);
        Transaction transaction = transactionRepository.findByOrderCode(orderCode)
                .orElseThrow(() -> new AppException(ErrorCode.TRANSACTION_NOT_FOUND));

        if (transaction.getStatus() != TransactionStatus.PENDING && transaction.getStatus() != TransactionStatus.PENDING_PAYMENT) {
            throw new AppException(ErrorCode.TRANSACTION_ALREADY_PROCESSED);
        }

        // Set status to CANCELED
        transaction.setStatus(TransactionStatus.CANCELED);
        transactionRepository.save(transaction);

        // Cancel on PayOS side
        try {
            payOSService.cancelPaymentLink(Long.parseLong(orderCode), "User cancelled payment");
            log.info("Cancelled payment link on PayOS for orderCode: {}", orderCode);
        } catch (Exception e) {
            log.error("Failed to cancel payment link on PayOS for orderCode: {}", orderCode, e);
        }
    }
}
