package vn.sep490.backend.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.sep490.backend.entity.RegistrationFeePlan;
import vn.sep490.backend.entity.Transaction;
import vn.sep490.backend.enums.PaymentMethod;
import vn.sep490.backend.enums.RegistrationStatus;
import vn.sep490.backend.enums.TransactionStatus;
import vn.sep490.backend.repository.RegistrationFeePlanRepository;
import vn.sep490.backend.repository.TransactionRepository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentSchedulerTest {

    @Mock
    private TransactionRepository transactionRepository;

    @Mock
    private RegistrationFeePlanRepository registrationFeePlanRepository;

    @Mock
    private PayOSService payOSService;

    @InjectMocks
    private PaymentScheduler paymentScheduler;

    @Test
    void checkPendingTransactions_NoTransactions_DoesNothing() {
        when(transactionRepository.findByStatusInAndCreatedAtBefore(anyList(), any(LocalDateTime.class)))
                .thenReturn(Collections.emptyList());

        paymentScheduler.checkPendingTransactions();

        verify(transactionRepository, never()).save(any(Transaction.class));
        verify(registrationFeePlanRepository, never()).save(any(RegistrationFeePlan.class));
    }

    @Test
    void checkPendingTransactions_PayosTransactionPaid_UpdatesToSuccessAndApproved() throws Exception {
        RegistrationFeePlan feePlan = new RegistrationFeePlan();
        feePlan.setPaymented(false);
        feePlan.setBalanceDue(BigDecimal.TEN);

        Transaction transaction = new Transaction();
        transaction.setTransactionId(1L);
        transaction.setOrderCode("12345");
        transaction.setPaymentMethod(PaymentMethod.PAYOS);
        transaction.setStatus(TransactionStatus.PENDING);
        transaction.setRegistrationFeePlan(feePlan);
        transaction.setCreatedAt(LocalDateTime.now().minusMinutes(10));

        when(transactionRepository.findByStatusInAndCreatedAtBefore(anyList(), any(LocalDateTime.class)))
                .thenReturn(List.of(transaction));

        Map<String, Object> payosInfo = new HashMap<>();
        payosInfo.put("status", "PAID");
        when(payOSService.getPaymentLinkInformation(12345L)).thenReturn(payosInfo);

        paymentScheduler.checkPendingTransactions();

        assertEquals(TransactionStatus.PAID, transaction.getStatus());
        assertNotNull(transaction.getPaidAt());
        assertTrue(feePlan.getPaymented());
        assertEquals(BigDecimal.ZERO, feePlan.getBalanceDue());
        assertEquals(RegistrationStatus.APPROVED, feePlan.getStatus());

        verify(transactionRepository, times(1)).save(transaction);
        verify(registrationFeePlanRepository, times(1)).save(feePlan);
        verify(payOSService, never()).cancelPaymentLink(anyLong(), anyString());
    }

    @Test
    void checkPendingTransactions_PayosTransactionUnpaid_UpdatesToFailedAndRejectedAndCancelsLink() throws Exception {
        RegistrationFeePlan feePlan = new RegistrationFeePlan();
        feePlan.setPaymented(false);
        feePlan.setStatus(RegistrationStatus.PENDING);

        Transaction transaction = new Transaction();
        transaction.setTransactionId(2L);
        transaction.setOrderCode("67890");
        transaction.setPaymentMethod(PaymentMethod.PAYOS);
        transaction.setStatus(TransactionStatus.PENDING);
        transaction.setRegistrationFeePlan(feePlan);
        transaction.setCreatedAt(LocalDateTime.now().minusMinutes(6));

        when(transactionRepository.findByStatusInAndCreatedAtBefore(anyList(), any(LocalDateTime.class)))
                .thenReturn(List.of(transaction));

        Map<String, Object> payosInfo = new HashMap<>();
        payosInfo.put("status", "PENDING"); // or CANCELLED / EXPIRED
        when(payOSService.getPaymentLinkInformation(67890L)).thenReturn(payosInfo);

        paymentScheduler.checkPendingTransactions();

        assertEquals(TransactionStatus.CANCELED, transaction.getStatus());
        assertEquals(RegistrationStatus.REJECTED, feePlan.getStatus());

        verify(transactionRepository, times(1)).save(transaction);
        verify(registrationFeePlanRepository, times(1)).save(feePlan);
        verify(payOSService, times(1)).cancelPaymentLink(eq(67890L), anyString());
    }

    @Test
    void checkPendingTransactions_PayosTransactionApiException_DefaultsToFailedAndRejected() throws Exception {
        RegistrationFeePlan feePlan = new RegistrationFeePlan();
        feePlan.setPaymented(false);
        feePlan.setStatus(RegistrationStatus.PENDING);

        Transaction transaction = new Transaction();
        transaction.setTransactionId(3L);
        transaction.setOrderCode("11111");
        transaction.setPaymentMethod(PaymentMethod.PAYOS);
        transaction.setStatus(TransactionStatus.PENDING);
        transaction.setRegistrationFeePlan(feePlan);
        transaction.setCreatedAt(LocalDateTime.now().minusMinutes(7));

        when(transactionRepository.findByStatusInAndCreatedAtBefore(anyList(), any(LocalDateTime.class)))
                .thenReturn(List.of(transaction));

        when(payOSService.getPaymentLinkInformation(11111L)).thenThrow(new RuntimeException("API error"));

        paymentScheduler.checkPendingTransactions();

        assertEquals(TransactionStatus.CANCELED, transaction.getStatus());
        assertEquals(RegistrationStatus.REJECTED, feePlan.getStatus());

        verify(transactionRepository, times(1)).save(transaction);
        verify(registrationFeePlanRepository, times(1)).save(feePlan);
    }

    @Test
    void checkPendingTransactions_CashTransaction_IsIgnored() {
        Transaction transaction = new Transaction();
        transaction.setTransactionId(4L);
        transaction.setOrderCode("OFFLINE_123");
        transaction.setPaymentMethod(PaymentMethod.CASH);
        transaction.setStatus(TransactionStatus.PENDING);
        transaction.setCreatedAt(LocalDateTime.now().minusMinutes(8));

        when(transactionRepository.findByStatusInAndCreatedAtBefore(anyList(), any(LocalDateTime.class)))
                .thenReturn(List.of(transaction));

        paymentScheduler.checkPendingTransactions();

        assertEquals(TransactionStatus.PENDING, transaction.getStatus());
        verify(transactionRepository, never()).save(any(Transaction.class));
        verify(registrationFeePlanRepository, never()).save(any(RegistrationFeePlan.class));
    }
}
