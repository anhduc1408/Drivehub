package vn.sep490.backend.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.entity.RegistrationFeePlan;
import vn.sep490.backend.entity.Transaction;
import vn.sep490.backend.enums.PaymentMethod;
import vn.sep490.backend.enums.RegistrationStatus;
import vn.sep490.backend.enums.TransactionStatus;
import vn.sep490.backend.repository.RegistrationFeePlanRepository;
import vn.sep490.backend.repository.TransactionRepository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentScheduler {

    private final TransactionRepository transactionRepository;
    private final RegistrationFeePlanRepository registrationFeePlanRepository;
    private final PayOSService payOSService;

    @Scheduled(cron = "0 * * * * ?") // Runs every minute
    @Transactional
    public void checkPendingTransactions() {
        log.info("Running scheduled cron check for pending transactions older than 5 minutes...");
        LocalDateTime cutoffTime = LocalDateTime.now().minusMinutes(5);

        List<Transaction> pendingTransactions = transactionRepository.findByStatusInAndCreatedAtBefore(
                List.of(TransactionStatus.PENDING, TransactionStatus.PENDING_PAYMENT), cutoffTime
        );

        for (Transaction transaction : pendingTransactions) {
            // Only process PAYOS transactions. Offline CASH transactions are processed manually by manager.
            if (transaction.getPaymentMethod() == PaymentMethod.PAYOS) {
                log.info("Found pending PayOS transaction ID: {}, OrderCode: {}, CreatedAt: {}",
                        transaction.getTransactionId(), transaction.getOrderCode(), transaction.getCreatedAt());

                try {
                    Map<String, Object> payOSData = payOSService.getPaymentLinkInformation(Long.parseLong(transaction.getOrderCode()));
                    String payOSStatus = (String) payOSData.get("status");
                    log.info("PayOS status for transaction {}: {}", transaction.getOrderCode(), payOSStatus);

                    if ("PAID".equals(payOSStatus)) {
                        transaction.setStatus(TransactionStatus.PAID);
                        transaction.setPaidAt(LocalDateTime.now());
                        transactionRepository.save(transaction);

                        RegistrationFeePlan feePlan = transaction.getRegistrationFeePlan();
                        if (feePlan != null) {
                            feePlan.setPaymented(true);
                            feePlan.setBalanceDue(BigDecimal.ZERO);
                            feePlan.setStatus(RegistrationStatus.APPROVED);
                            registrationFeePlanRepository.save(feePlan);
                        }
                        log.info("Successfully approved transaction orderCode: {} based on PAID status in PayOS", transaction.getOrderCode());
                    } else {
                        // Mark as CANCELED / REJECTED
                        transaction.setStatus(TransactionStatus.CANCELED);
                        transactionRepository.save(transaction);

                        RegistrationFeePlan feePlan = transaction.getRegistrationFeePlan();
                        if (feePlan != null) {
                            feePlan.setStatus(RegistrationStatus.REJECTED);
                            registrationFeePlanRepository.save(feePlan);
                        }

                        // Try to cancel the payment link on PayOS side if it is still open
                        try {
                            payOSService.cancelPaymentLink(Long.parseLong(transaction.getOrderCode()), "Payment time limit exceeded (5 minutes)");
                            log.info("Cancelled payment link on PayOS for orderCode: {}", transaction.getOrderCode());
                        } catch (Exception ex) {
                            log.warn("Could not cancel PayOS payment link for orderCode: {} (maybe already cancelled/expired): {}",
                                    transaction.getOrderCode(), ex.getMessage());
                        }
                        log.info("Rejected transaction orderCode: {} as it was not completed after 5 minutes", transaction.getOrderCode());
                    }
                } catch (Exception e) {
                    log.error("Error checking PayOS status for orderCode: {} - setting to CANCELED/REJECTED", transaction.getOrderCode(), e);
                    // Default to CANCELED if the query/API fails after 5 minutes to prevent infinite PENDING loop
                    transaction.setStatus(TransactionStatus.CANCELED);
                    transactionRepository.save(transaction);

                    RegistrationFeePlan feePlan = transaction.getRegistrationFeePlan();
                    if (feePlan != null) {
                        feePlan.setStatus(RegistrationStatus.REJECTED);
                        registrationFeePlanRepository.save(feePlan);
                    }
                }
            }
        }
    }
}
