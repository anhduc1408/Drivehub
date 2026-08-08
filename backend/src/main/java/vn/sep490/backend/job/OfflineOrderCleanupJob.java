package vn.sep490.backend.job;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.entity.Transaction;
import vn.sep490.backend.enums.PaymentMethod;
import vn.sep490.backend.enums.TransactionStatus;
import vn.sep490.backend.repository.TransactionRepository;

import java.time.LocalDateTime;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class OfflineOrderCleanupJob {

    private final TransactionRepository transactionRepository;

    // Runs every day at 1:00 AM
    @Scheduled(cron = "0 0 1 * * ?")
    @Transactional
    public void cancelExpiredOfflineOrders() {
        log.info("Starting OfflineOrderCleanupJob: Canceling expired offline PENDING_PAYMENT orders...");
        LocalDateTime threshold = LocalDateTime.now().minusDays(3);
        
        List<Transaction> expiredTransactions = transactionRepository.findByStatusAndPaymentMethodAndCreatedAtBefore(
                TransactionStatus.PENDING_PAYMENT, 
                PaymentMethod.CASH, 
                threshold
        );

        if (!expiredTransactions.isEmpty()) {
            expiredTransactions.forEach(tx -> {
                tx.setStatus(TransactionStatus.CANCELED);
                log.info("Canceled expired offline order: {}", tx.getOrderCode());
            });
            transactionRepository.saveAll(expiredTransactions);
            log.info("Finished OfflineOrderCleanupJob: Canceled {} orders.", expiredTransactions.size());
        } else {
            log.info("Finished OfflineOrderCleanupJob: No expired orders found.");
        }
    }
}
