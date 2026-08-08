package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.Transaction;
import vn.sep490.backend.enums.PaymentMethod;
import vn.sep490.backend.enums.TransactionStatus;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
import java.util.List;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {
        List<Transaction> findByLearner_UserId(int learnerId);

        Optional<Transaction> findByOrderCode(String orderCode);

        Page<Transaction> findByStatusAndPaymentMethod(TransactionStatus status, PaymentMethod paymentMethod,
                        Pageable pageable);

        List<Transaction> findByStatusAndPaymentMethodAndCreatedAtBefore(TransactionStatus status,
                        PaymentMethod paymentMethod, java.time.LocalDateTime date);

        boolean existsByLearnerAndStatus(vn.sep490.backend.entity.User learner, TransactionStatus status);

        boolean existsByLearnerAndStatusAndCategory(vn.sep490.backend.entity.User learner, TransactionStatus status,
                        vn.sep490.backend.enums.CourseCategory category);

        List<Transaction> findByLearnerAndStatus(vn.sep490.backend.entity.User learner, TransactionStatus status);

        List<Transaction> findByStatusAndCreatedAtBefore(TransactionStatus status, java.time.LocalDateTime createdAt);

        List<Transaction> findByStatusInAndCreatedAtBefore(java.util.List<TransactionStatus> statuses, java.time.LocalDateTime createdAt);

        boolean existsByRegistrationFeePlan_RegistrationFeePlanIdAndStatusIn(Long planId,
                        java.util.List<TransactionStatus> statuses);

        @Query("SELECT t FROM Transaction t WHERE " +
                        "(:search IS NULL OR " +
                        "LOWER(t.orderCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
                        "LOWER(t.transferContent) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
                        "LOWER(t.learner.fullName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
                        "LOWER(t.learner.email) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
                        "LOWER(t.learner.phone) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
                        "(:statuses IS NULL OR t.status IN :statuses) AND " +
                        "(:paymentMethod IS NULL OR t.paymentMethod = :paymentMethod) AND " +
                        "(:startDate IS NULL OR t.createdAt >= :startDate) AND " +
                        "(:endDate IS NULL OR t.createdAt <= :endDate)")
        Page<Transaction> searchTransactions(
                        @Param("search") String search,
                        @Param("statuses") java.util.List<TransactionStatus> statuses,
                        @Param("paymentMethod") PaymentMethod paymentMethod,
                        @Param("startDate") java.time.LocalDateTime startDate,
                        @Param("endDate") java.time.LocalDateTime endDate,
                        Pageable pageable);

        @Query("SELECT t FROM Transaction t WHERE (t.status = vn.sep490.backend.enums.TransactionStatus.SUCCESS OR t.status = vn.sep490.backend.enums.TransactionStatus.PAID OR t.status = vn.sep490.backend.enums.TransactionStatus.PAID_LATE OR t.status = vn.sep490.backend.enums.TransactionStatus.PAID_LATE_CONFLICT) AND t.paidAt BETWEEN :start AND :end")
        List<Transaction> findSuccessTransactionsInPeriod(
                        @Param("start") java.time.LocalDateTime start,
                        @Param("end") java.time.LocalDateTime end);
}
