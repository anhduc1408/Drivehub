package vn.sep490.backend.mapper;

import org.springframework.stereotype.Component;
import vn.sep490.backend.dto.response.OfflineTransactionResponse;
import vn.sep490.backend.dto.response.TransactionResponse;
import vn.sep490.backend.dto.response.TuitionDetailResponse;
import vn.sep490.backend.dto.response.TuitionResponse;
import vn.sep490.backend.entity.RegistrationFeePlan;
import vn.sep490.backend.entity.Transaction;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Component
public class TuitionMapper {
        public TransactionResponse toTransactionResponse(Transaction transaction) {
                return new TransactionResponse(
                        transaction.getTransactionId(),
                        transaction.getOrderCode(),
                        transaction.getAmount(),
                        transaction.getOrderInfo(),
                        transaction.getTransferContent(),
                        transaction.getStatus() != null ? transaction.getStatus().name() : null,
                        transaction.getPaymentMethod() != null ? transaction.getPaymentMethod().name() : null,
                        transaction.getProviderTransactionId(),
                        transaction.getCheckoutUrl(),
                        transaction.getPaidAt(),
                        transaction.getLearner() != null ? transaction.getLearner().getFullName() : null,
                        transaction.getLearner() != null ? transaction.getLearner().getEmail() : null,
                        transaction.getLearner() != null ? transaction.getLearner().getPhone() : null,
                        transaction.getEnrollment() != null && transaction.getEnrollment().getCourse() != null
                                ? transaction.getEnrollment().getCourse().getName() : null,
                        transaction.getRegistrationFeePlan() != null ? transaction.getRegistrationFeePlan().getName() : null,
                        transaction.getCreatedAt()
                );
        }

        public OfflineTransactionResponse toOfflineTransactionResponse(Transaction transaction) {
                return new OfflineTransactionResponse(
                        transaction.getTransactionId(),
                        transaction.getOrderCode(),
                        transaction.getAmount(),
                        transaction.getOrderInfo(),
                        transaction.getTransferContent(),
                        transaction.getStatus() != null ? transaction.getStatus().name() : null,
                        transaction.getPaymentMethod() != null ? transaction.getPaymentMethod().name() : null,
                        transaction.getCheckoutUrl(),
                        transaction.getLearner() != null ? transaction.getLearner().getFullName() : null,
                        transaction.getLearner() != null ? transaction.getLearner().getEmail() : null,
                        transaction.getRegistrationFeePlan() != null ? transaction.getRegistrationFeePlan().getName() : null,
                        transaction.getCreatedAt()
                );
        }

        public TuitionResponse toTuitionResponse(
                        BigDecimal totalTuition,
                        BigDecimal amountPaid,
                        BigDecimal remainingDebt,
                        LocalDate nearestDueDate,
                        Boolean isOverdue,
                        Boolean isPaymentPending,
                        List<TuitionDetailResponse> details) {
                return new TuitionResponse(
                                totalTuition,
                                amountPaid,
                                remainingDebt,
                                nearestDueDate,
                                isOverdue,
                                isPaymentPending,
                                details);
        }

        public TuitionDetailResponse toTuitionDetailResponse(RegistrationFeePlan plan, String transactionCode, String currentStatus) {
                boolean isOverdue = plan.getBalanceDue() != null
                                && plan.getBalanceDue().compareTo(BigDecimal.ZERO) > 0
                                && plan.getDueDate() != null
                                && plan.getDueDate().isBefore(LocalDate.now());

                return new TuitionDetailResponse(
                                plan.getRegistrationFeePlanId(),
                                plan.getName(),
                                plan.getNote(),
                                plan.getDueDate(),
                                plan.getAmount(),
                                currentStatus,
                                transactionCode,
                                isOverdue,
                                plan.getSubmission());
        }
}
