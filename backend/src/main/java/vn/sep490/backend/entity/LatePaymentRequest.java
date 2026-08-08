// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\entity\LatePaymentRequest.java
package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;
import vn.sep490.backend.enums.RequestStatus;

import java.time.LocalDate;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "late_payment_requests")
public class LatePaymentRequest extends AuditModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "late_payment_request_id")
    private Long latePaymentRequestId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "learner_id", referencedColumnName = "user_id", nullable = false)
    private User learner;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "enrollment_id", referencedColumnName = "enrollment_id", nullable = false)
    private Enrollment enrollment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "registration_fee_plan_id", referencedColumnName = "registration_fee_plan_id")
    private RegistrationFeePlan registrationFeePlan;

    @Column(name = "reason", columnDefinition = "TEXT", nullable = false)
    private String reason;

    @Column(name = "expected_pay_date", nullable = false)
    private LocalDate expectedPayDate;

    @Column(name = "evidence_image", length = 255)
    private String evidenceImage;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 50)
    @Builder.Default
    private RequestStatus status = RequestStatus.PENDING;

    @Column(name = "reject_reason", columnDefinition = "TEXT")
    private String rejectReason;
}