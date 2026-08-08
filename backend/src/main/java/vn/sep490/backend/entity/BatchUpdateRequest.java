package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import vn.sep490.backend.enums.BatchUpdateRequestStatus;

/**
 * Shadow table cho UC "Request Class Metadata Update" (UC-09).
 * Lưu payload thay đổi dưới dạng JSON, không sửa trực tiếp bảng batches.
 * BR-37: Domain Boundary Rule — tách biệt hoàn toàn payload khỏi bảng chính.
 * BR-38: Dual State Machine — Classes.status giữ nguyên OPEN, chỉ thao tác trên bảng này.
 */
@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "batch_update_requests", indexes = {
    @Index(name = "idx_batch_update_req_batch", columnList = "batch_id"),
    @Index(name = "idx_batch_update_req_status", columnList = "status")
})
public class BatchUpdateRequest extends AuditModel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "batch_update_request_id")
    private Long id;

    /** Lớp học liên quan */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "batch_id", referencedColumnName = "batch_id", nullable = false)
    private Batch batch;

    /**
     * JSON payload chứa các trường thay đổi (name, capacity, startDate, endDate, examLocationId, note).
     * Được serialize từ BatchRequest khi Manager gửi yêu cầu.
     */
    @Column(name = "payload_json", columnDefinition = "TEXT", nullable = false)
    private String payloadJson;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 50, nullable = false)
    @Builder.Default
    private BatchUpdateRequestStatus status = BatchUpdateRequestStatus.PENDING;

    @Column(name = "rejection_note", length = 1000)
    private String rejectionNote;
}
