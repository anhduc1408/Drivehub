package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;
import vn.sep490.backend.enums.PaymentMethod;
import vn.sep490.backend.enums.TransactionStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "transactions")
public class Transaction extends AuditModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "transaction_id")
    private Long transactionId;

    @Enumerated(EnumType.STRING)
    @Column(name = "category", nullable = false)
    private vn.sep490.backend.enums.CourseCategory category;

    @Column(name = "order_code", unique = true, length = 255)
    private String orderCode;

    @Column(name = "amount", precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(name = "order_info", length = 255)
    private String orderInfo;

    @Column(name = "transfer_content", unique = true, length = 255)
    private String transferContent;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "enrollment_id", referencedColumnName = "enrollment_id")
    private Enrollment enrollment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "registration_fee_plan_id", referencedColumnName = "registration_fee_plan_id")
    private RegistrationFeePlan registrationFeePlan;

    @Column(name = "schedule_index")
    private Integer scheduleIndex;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "learner_id", referencedColumnName = "user_id", nullable = false)
    private User learner;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sale_id", referencedColumnName = "user_id")
    private User sale;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method", length = 50, columnDefinition = "varchar(50)")
    @Builder.Default
    private PaymentMethod paymentMethod = PaymentMethod.PAYOS;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 50, columnDefinition = "varchar(50)")
    @Builder.Default
    private TransactionStatus status = TransactionStatus.PENDING_PAYMENT;

    @Column(name = "provider_transaction_id", length = 255)
    private String providerTransactionId;

    @Column(name = "checkout_url", length = 1000)
    private String checkoutUrl;

    @Column(name = "paid_at")
    private LocalDateTime paidAt;

    @Column(name = "raw_payload", columnDefinition = "JSON")
    private String rawPayload;

    @Column(name = "idempotency_key", length = 255)
    private String idempotencyKey;
}