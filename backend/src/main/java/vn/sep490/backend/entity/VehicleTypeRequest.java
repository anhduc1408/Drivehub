package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import vn.sep490.backend.enums.RequestStatus;
import vn.sep490.backend.enums.VehicleType;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "vehicle_type_requests")
public class VehicleTypeRequest extends AuditModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "vehicle_type_request_id")
    private Long vehicleTypeRequestId;

    // Buổi dạy liên quan
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "booking_id", referencedColumnName = "booking_id", nullable = false)
    private Booking booking;

    // Giảng viên gửi yêu cầu
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "instructor_id", referencedColumnName = "user_id", nullable = false)
    private User instructor;

    // Loại xe giảng viên muốn xác nhận
    @Enumerated(EnumType.STRING)
    @Column(name = "requested_type", length = 30, nullable = false)
    private VehicleType requestedType;

    // Trạng thái yêu cầu
    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 50)
    @Builder.Default
    private RequestStatus status = RequestStatus.PENDING;

    // Owner phê duyệt
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by", referencedColumnName = "user_id")
    private User reviewedBy;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    // Ghi chú của giảng viên khi gửi yêu cầu
    @Column(name = "note", columnDefinition = "TEXT")
    private String note;

    // Lý do từ chối (Owner điền khi REJECTED)
    @Column(name = "reject_reason", length = 500)
    private String rejectReason;
}
