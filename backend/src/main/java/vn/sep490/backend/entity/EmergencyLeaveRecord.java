package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

/**
 * UC: Submit Emergency Leave — Lưu lịch sử đơn nghỉ khẩn cấp của giảng viên.
 * Mỗi lần giảng viên bấm "Báo bận khẩn cấp" với lý do, một bản ghi được tạo tại đây.
 */
@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "emergency_leave_records")
public class EmergencyLeaveRecord extends AuditModel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    /** Giảng viên báo bận */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "instructor_id", referencedColumnName = "user_id", nullable = false)
    private User instructor;

    /** Ngày nghỉ */
    @Column(name = "leave_date", nullable = false)
    private LocalDate leaveDate;

    /** Ca học bị ảnh hưởng */
    @Column(name = "time_slot", nullable = false)
    private int timeSlot;

    /** Lý do nghỉ khẩn cấp (bắt buộc) */
    @Column(name = "reason", columnDefinition = "TEXT", nullable = false)
    private String reason;

    /** URL ảnh minh chứng (tùy chọn) */
    @Column(name = "evidence_url", length = 1000)
    private String evidenceUrl;

    /** Số học viên bị ảnh hưởng (0 nếu ca trống) */
    @Column(name = "affected_learner_count", nullable = false)
    private int affectedLearnerCount;

    /** Tên học viên bị ảnh hưởng (null nếu ca trống) */
    @Column(name = "affected_learner_name", length = 255)
    private String affectedLearnerName;

    /** Email học viên bị ảnh hưởng (null nếu ca trống) */
    @Column(name = "affected_learner_email", length = 255)
    private String affectedLearnerEmail;
}
