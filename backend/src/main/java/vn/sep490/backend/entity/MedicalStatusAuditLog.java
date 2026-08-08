// d:\SE_GRA_ELE\drivehub\backend\src\main\java\vn\sep490\backend\entity\MedicalStatusAuditLog.java
package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * Audit Log for health checkup status changes (UC-61 BR-06).
 * Records: Manager ID, Timestamp, Status From/To.
 */
@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "medical_status_audit_logs", indexes = {
    @Index(name = "idx_med_audit_enrollment", columnList = "enrollment_id"),
    @Index(name = "idx_med_audit_manager", columnList = "manager_user_id"),
    @Index(name = "idx_med_audit_ts", columnList = "changed_at")
})
public class MedicalStatusAuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "enrollment_id", referencedColumnName = "enrollment_id", nullable = false)
    private Enrollment enrollment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "manager_user_id", referencedColumnName = "user_id", nullable = false)
    private User manager;

    @Column(name = "status_from", nullable = false, length = 50)
    private String statusFrom;

    @Column(name = "status_to", nullable = false, length = 50)
    private String statusTo;

    @Column(name = "changed_at", nullable = false)
    private LocalDateTime changedAt;

    @Column(name = "idempotency_key", length = 64)
    private String idempotencyKey;
}
