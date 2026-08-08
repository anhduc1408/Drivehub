package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;
import vn.sep490.backend.enums.AttendanceStatus;
import vn.sep490.backend.enums.BookingStatus;
import vn.sep490.backend.enums.VehicleType;

import java.time.LocalDate;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "bookings")
public class Booking extends AuditModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "booking_id")
    private Long bookingId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "learner_id", referencedColumnName = "user_id", nullable = false)
    private User learner;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "instructor_id", referencedColumnName = "user_id", nullable = false)
    private User instructor;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "batch_id", referencedColumnName = "batch_id")
    private Batch batch;

    // ĐIỂM TỐI ƯU: Link tới Enrollment để check công nợ khóa học
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "enrollment_id", referencedColumnName = "enrollment_id")
    private Enrollment enrollment;

    @Column(name = "booking_date", nullable = false)
    private LocalDate bookingDate;

    @Column(name = "time_slot", nullable = false)
    private int timeSlot;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 50)
    @Builder.Default
    private BookingStatus status = BookingStatus.BOOKED;

    @Enumerated(EnumType.STRING)
    @Column(name = "attendance", length = 50)
    @Builder.Default
    private AttendanceStatus attendance = AttendanceStatus.PENDING;

    @Column(name = "attendance_reminder_sent")
    @Builder.Default
    private Boolean attendanceReminderSent = false;

    // UC 3.3.1.70: Đánh dấu đã gửi email yêu cầu feedback cho học viên (chỉ gửi 1 lần)
    @Column(name = "feedback_email_sent")
    @Builder.Default
    private Boolean feedbackEmailSent = false;

    @Column(name = "instructor_note", columnDefinition = "TEXT")
    private String instructorNote;

    @Column(name = "late_minutes")
    private Integer lateMinutes;

    @Column(name = "late_reason", length = 500)
    private String lateReason;

    // UC 3.3.1.79: Loại xe dùng cho buổi dạy (phục vụ tính lương)
    // Mặc định CENTER_VEHICLE, chỉ thay đổi khi Owner phê duyệt VehicleTypeRequest
    @Enumerated(EnumType.STRING)
    @Column(name = "vehicle_type", length = 30, columnDefinition = "varchar(30) DEFAULT 'CENTER_VEHICLE'")
    @Builder.Default
    private VehicleType vehicleType = VehicleType.CENTER_VEHICLE;
}