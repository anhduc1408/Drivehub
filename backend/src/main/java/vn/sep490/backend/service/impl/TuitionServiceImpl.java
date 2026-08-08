package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.response.TuitionDetailResponse;
import vn.sep490.backend.dto.response.TuitionResponse;
import vn.sep490.backend.entity.Enrollment;
import vn.sep490.backend.entity.RegistrationFeePlan;
import vn.sep490.backend.entity.Transaction;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.enums.TransactionStatus;
import vn.sep490.backend.dto.request.OfflinePaymentRequest;
import vn.sep490.backend.enums.RegistrationStatus;
import vn.sep490.backend.enums.PaymentMethod;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.TuitionMapper;
import vn.sep490.backend.repository.RegistrationFeePlanRepository;
import vn.sep490.backend.repository.EnrollmentRepository;
import vn.sep490.backend.repository.TransactionRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.service.TuitionService;
import vn.sep490.backend.websocket.OfflinePaymentWebSocketHandler;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class TuitionServiceImpl implements TuitionService {

        private final UserRepository userRepository;
        private final EnrollmentRepository enrollmentRepository;
        private final RegistrationFeePlanRepository registrationFeePlanRepository;
        private final TransactionRepository transactionRepository;
        private final TuitionMapper tuitionMapper;
        private final OfflinePaymentWebSocketHandler offlinePaymentWebSocketHandler;

        @Override
        @Transactional(readOnly = true)
        public TuitionResponse getMyTuition() {
                String email = SecurityContextHolder.getContext().getAuthentication().getName();
                User user = userRepository.findByEmail(email)
                                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

                int userId = user.getUserId();

                List<Enrollment> registrations = enrollmentRepository.findByLearner_UserId(userId);
                if (registrations.isEmpty()) {
                        return tuitionMapper.toTuitionResponse(
                                        BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, null, false, false,
                                        List.of());
                }

                Enrollment latestRegistration = registrations.get(registrations.size() - 1);
                List<RegistrationFeePlan> feePlans = registrationFeePlanRepository
                                .findByEnrollment_EnrollmentIdOrderBySubmissionAsc(latestRegistration.getEnrollmentId());
                List<Transaction> transactions = transactionRepository.findByLearner_UserId(userId);

                BigDecimal totalTuition = feePlans.stream()
                                .map(RegistrationFeePlan::getAmount)
                                .reduce(BigDecimal.ZERO, BigDecimal::add);

                BigDecimal amountPaid = transactions.stream()
                                .filter(t -> t.getStatus() == TransactionStatus.PAID
                                                || t.getStatus() == TransactionStatus.PAID_LATE
                                                || t.getStatus() == TransactionStatus.PAID_LATE_CONFLICT)
                                .map(Transaction::getAmount)
                                .reduce(BigDecimal.ZERO, BigDecimal::add);

                BigDecimal remainingDebt = totalTuition.subtract(amountPaid);
                if (remainingDebt.compareTo(BigDecimal.ZERO) < 0) {
                        remainingDebt = BigDecimal.ZERO;
                }

                LocalDate nearestDueDate = feePlans.stream()
                                .filter(plan -> Boolean.FALSE.equals(plan.getPaymented()))
                                .map(RegistrationFeePlan::getDueDate)
                                .filter(java.util.Objects::nonNull)
                                .min(LocalDate::compareTo)
                                .orElse(null);

                boolean isOverdue = false;
                if (remainingDebt.compareTo(BigDecimal.ZERO) > 0 && nearestDueDate != null) {
                        isOverdue = LocalDate.now().isAfter(nearestDueDate);
                }

                boolean isPaymentPending = transactions.stream()
                                .anyMatch(t -> t.getStatus() == TransactionStatus.PENDING_PAYMENT);

                List<TuitionDetailResponse> details = feePlans.stream().map(plan -> {
                        String txCode = null;
                        String currentStatus = plan.getStatus() != null ? plan.getStatus().name() : null;

                        List<Transaction> planTxs = transactions.stream()
                                        .filter(t -> t.getRegistrationFeePlan() != null
                                                        && t.getRegistrationFeePlan().getRegistrationFeePlanId()
                                                                        .equals(plan.getRegistrationFeePlanId()))
                                        .toList();

                        Optional<Transaction> successTx = planTxs.stream()
                                        .filter(t -> t.getStatus() == TransactionStatus.PAID
                                                        || t.getStatus() == TransactionStatus.PAID_LATE
                                                        || t.getStatus() == TransactionStatus.PAID_LATE_CONFLICT)
                                        .findFirst();

                        if (successTx.isPresent()) {
                                txCode = successTx.get().getOrderCode();
                                currentStatus = "PAID";
                        } else {
                                boolean hasPendingCash = planTxs.stream()
                                                .anyMatch(t -> (t.getStatus() == TransactionStatus.PENDING || t.getStatus() == TransactionStatus.PENDING_PAYMENT)
                                                                && PaymentMethod.CASH.equals(t.getPaymentMethod()));
                                boolean hasPendingPayOS = planTxs.stream()
                                                .anyMatch(t -> (t.getStatus() == TransactionStatus.PENDING || t.getStatus() == TransactionStatus.PENDING_PAYMENT)
                                                                && PaymentMethod.PAYOS.equals(t.getPaymentMethod()));
                                if (hasPendingCash) {
                                        currentStatus = "WAITING_APPROVAL";
                                } else if (hasPendingPayOS) {
                                        currentStatus = "PENDING_PAYMENT";
                                }
                        }



                        return tuitionMapper.toTuitionDetailResponse(plan, txCode, currentStatus);
                }).collect(Collectors.toList());

                return tuitionMapper.toTuitionResponse(
                                totalTuition, amountPaid, remainingDebt, nearestDueDate, isOverdue, isPaymentPending,
                                details);
        }

        @Override
        @Transactional
        public void submitOfflinePayment(Long planId, OfflinePaymentRequest request) {
                String email = SecurityContextHolder.getContext().getAuthentication().getName();
                User user = userRepository.findByEmail(email)
                                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

                RegistrationFeePlan feePlan = registrationFeePlanRepository.findByIdForUpdate(planId)
                                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_REGISTRATION_NOT_FOUND));

                if (feePlan.getEnrollment().getLearner().getUserId() != user.getUserId()) {
                        throw new AppException(ErrorCode.UNAUTHENTICATED);
                }

                boolean hasActiveTransaction = transactionRepository.existsByRegistrationFeePlan_RegistrationFeePlanIdAndStatusIn(
                                planId, List.of(
                                                TransactionStatus.PENDING,
                                                TransactionStatus.PENDING_PAYMENT,
                                                TransactionStatus.SUCCESS,
                                                TransactionStatus.PAID,
                                                TransactionStatus.PAID_LATE,
                                                TransactionStatus.PAID_LATE_CONFLICT
                                )
                );
                if (hasActiveTransaction) {
                        throw new AppException(ErrorCode.TRANSACTION_ALREADY_PROCESSED);
                }

                // Check payment sequence: previous installments must be paid first
                if (feePlan.getSubmission() != null) {
                        List<RegistrationFeePlan> siblingPlans = registrationFeePlanRepository
                                        .findByEnrollment_EnrollmentIdOrderBySubmissionAsc(feePlan.getEnrollment().getEnrollmentId());
                        for (RegistrationFeePlan plan : siblingPlans) {
                                if (plan.getSubmission() != null && plan.getSubmission() < feePlan.getSubmission()
                                                && !Boolean.TRUE.equals(plan.getPaymented())) {
                                        throw new AppException(ErrorCode.UNPAID_PREVIOUS_INSTALLMENT);
                                }
                        }
                }

                Transaction transaction = Transaction.builder()
                                .category(feePlan.getEnrollment().getCourse().getCategory())
                                .learner(user)
                                .enrollment(feePlan.getEnrollment())
                                .registrationFeePlan(feePlan)
                                .amount(feePlan.getAmount())
                                .orderCode("OFFLINE_" + System.currentTimeMillis())
                                .orderInfo("Thanh toán offline cho: " + feePlan.getName())
                                .transferContent("OFFLINE_" + planId + "_" + System.currentTimeMillis())
                                .paymentMethod(PaymentMethod.CASH)
                                .status(TransactionStatus.PENDING_PAYMENT)
                                .checkoutUrl(request.getEvident())
                                .build();

                transactionRepository.save(transaction);
                offlinePaymentWebSocketHandler.notifyPaymentSuccess(user.getUserId(), planId);
        }
}
