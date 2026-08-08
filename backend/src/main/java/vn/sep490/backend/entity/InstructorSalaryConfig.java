package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "instructor_salary_configs")
public class InstructorSalaryConfig extends AuditModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "instructor_salary_config_id")
    private Long instructorSalaryConfigId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id", referencedColumnName = "course_id", nullable = false)
    private Course course;

    @Column(name = "base_slot_rate", precision = 12, scale = 2)
    private BigDecimal baseSlotRate; // Cho giảng viên dùng xe trung tâm

    @Column(name = "private_vehicle_slot_rate", precision = 12, scale = 2)
    private BigDecimal privateVehicleSlotRate; // Cho giảng viên dùng xe cá nhân


    @Column(name = "dat_completion_bonus", precision = 12, scale = 2)
    private BigDecimal datCompletionBonus; // Thưởng DAT khi học viên dùng Xe Trung tâm

    @Column(name = "private_vehicle_dat_bonus", precision = 12, scale = 2)
    private BigDecimal privateVehicleDatBonus; // Thưởng DAT khi học viên dùng Xe Cá nhân

    @Column(name = "effective_from", nullable = false)
    private LocalDate effectiveFrom;
}