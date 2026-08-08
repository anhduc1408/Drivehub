package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;
import vn.sep490.backend.enums.RegistrationStatus;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "registration_fee_plans")
public class RegistrationFeePlan extends AuditModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "registration_fee_plan_id")
    private Long registrationFeePlanId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "enrollment_id", referencedColumnName = "enrollment_id", nullable = false)
    private Enrollment enrollment;


    @Column(name = "name", length = 100)
    private String name;

    @Column(name = "amount", precision = 12, scale = 2)
    private BigDecimal amount;

    // ĐIỂM TỐI ƯU: Lưu số tiền còn nợ của kỳ hạn này
    @Column(name = "balance_due", precision = 12, scale = 2)
    private BigDecimal balanceDue;

    @Column(name = "due_date")
    private LocalDate dueDate;

    @Column(name = "note", columnDefinition = "TEXT")
    private String note;

    @Column(name = "register_method", length = 50)
    private String registerMethod;

    @Column(name = "paymented")
    @Builder.Default
    private Boolean paymented = false;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 50)
    private RegistrationStatus status;

    @Column(name = "submission")
    private Integer submission;
}