// c:/Code/DoAn/backend/src/main/java/vn/sep490/backend/entity/SalaryRecord.java
package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;
import vn.sep490.backend.enums.SalaryType;

import java.math.BigDecimal;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "salary_records")
public class SalaryRecord extends AuditModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "salary_record_id")
    private Long salaryRecordId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "instructor_id", referencedColumnName = "user_id", nullable = false)
    private User instructor;

    @Column(name = "amount", precision = 12, scale = 2, nullable = false)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(name = "salary_type", length = 50, nullable = false)
    private SalaryType salaryType;

    @Column(name = "description", length = 255)
    private String description;

    @Column(name = "month", nullable = false)
    private int month;

    @Column(name = "year", nullable = false)
    private int year;

    @Column(name = "reference_id")
    private Long referenceId;
}
