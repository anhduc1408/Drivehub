// c:/Code/DoAn/backend/src/test/java/vn/sep490/backend/service/PaymentServiceImplTest.java
package vn.sep490.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.response.OfflineTransactionResponse;
import vn.sep490.backend.dto.response.PageResponse;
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
import vn.sep490.backend.service.impl.PaymentServiceImpl;

import vn.sep490.backend.service.EnrollmentService;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentServiceImplTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private TransactionRepository transactionRepository;
    @Mock
    private RegistrationFeePlanRepository registrationFeePlanRepository;
    @Mock
    private PayOSService payOSService;
    @Mock
    private ObjectMapper objectMapper;
    @Mock
    private EmailService emailService;
    @Mock
    private TuitionMapper tuitionMapper;

    @Mock
    private EnrollmentService enrollmentService;

    @InjectMocks
    private PaymentServiceImpl paymentService;

    @Test
    void getPendingOfflinePayments_ReturnsPaginatedResult() {
        Pageable pageable = PageRequest.of(0, 10);
        Transaction mockTx = new Transaction();
        mockTx.setTransactionId(1L);
        Page<Transaction> mockPage = new PageImpl<>(Collections.singletonList(mockTx));

        when(transactionRepository.findByStatusAndPaymentMethod(
                TransactionStatus.PENDING_PAYMENT, PaymentMethod.CASH, pageable
        )).thenReturn(mockPage);

        OfflineTransactionResponse mockResponse = new OfflineTransactionResponse(
                1L, "TX_1", BigDecimal.TEN, "Info", "Content", "PENDING", "CASH", "url", "John", "john@test.com", "Plan 1", LocalDateTime.now()
        );
        when(tuitionMapper.toOfflineTransactionResponse(mockTx)).thenReturn(mockResponse);

        PageResponse<OfflineTransactionResponse> result = paymentService.getPendingOfflinePayments(pageable);

        assertNotNull(result);
        assertEquals(1, result.getPageNumber());
        assertEquals(1, result.getData().size());
        assertEquals(mockResponse, result.getData().get(0));
    }

    @Test
    void approveOfflinePayment_TransactionNotFound_ThrowsException() {
        when(transactionRepository.findById(1L)).thenReturn(Optional.empty());

        AppException ex = assertThrows(AppException.class, () -> paymentService.approveOfflinePayment(1L));
        assertEquals(ErrorCode.TRANSACTION_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    void approveOfflinePayment_TransactionAlreadyProcessed_ThrowsException() {
        Transaction mockTx = new Transaction();
        mockTx.setStatus(TransactionStatus.PAID);
        when(transactionRepository.findById(1L)).thenReturn(Optional.of(mockTx));

        AppException ex = assertThrows(AppException.class, () -> paymentService.approveOfflinePayment(1L));
        assertEquals(ErrorCode.TRANSACTION_ALREADY_PROCESSED, ex.getErrorCode());
    }

    @Test
    void approveOfflinePayment_Success_UpdatesStatusAndFeePlan() {
        RegistrationFeePlan feePlan = new RegistrationFeePlan();
        feePlan.setPaymented(false);
        feePlan.setBalanceDue(BigDecimal.TEN);

        Transaction mockTx = new Transaction();
        mockTx.setTransactionId(1L);
        mockTx.setStatus(TransactionStatus.PENDING_PAYMENT);
        mockTx.setRegistrationFeePlan(feePlan);

        when(transactionRepository.findById(1L)).thenReturn(Optional.of(mockTx));

        paymentService.approveOfflinePayment(1L);

        assertEquals(TransactionStatus.PAID, mockTx.getStatus());
        assertNotNull(mockTx.getPaidAt());

        verify(transactionRepository, times(1)).save(mockTx);
        verify(enrollmentService, times(1)).confirmEnrollment(mockTx, false);
    }

    @Test
    void rejectOfflinePayment_Success_SendsEmail() {
        User learner = new User();
        learner.setEmail("learner@test.com");
        learner.setFullName("Learner Test");

        RegistrationFeePlan feePlan = new RegistrationFeePlan();
        feePlan.setName("Plan A");

        Transaction mockTx = new Transaction();
        mockTx.setTransactionId(1L);
        mockTx.setStatus(TransactionStatus.PENDING_PAYMENT);
        mockTx.setLearner(learner);
        mockTx.setRegistrationFeePlan(feePlan);

        when(transactionRepository.findById(1L)).thenReturn(Optional.of(mockTx));

        paymentService.rejectOfflinePayment(1L, "Evidence is blur");

        assertEquals(TransactionStatus.CANCELED, mockTx.getStatus());
        verify(transactionRepository, times(1)).save(mockTx);
        verify(emailService, times(1)).sendPaymentRejectionEmail(
                "learner@test.com", "Learner Test", "Plan A", "Evidence is blur"
        );
    }
}
