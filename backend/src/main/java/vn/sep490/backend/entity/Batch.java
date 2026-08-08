package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import vn.sep490.backend.enums.BatchStatus;

import java.time.LocalDate;
import java.util.List;
import java.util.ArrayList;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "batches", indexes = {
    @Index(name = "idx_batch_creator_status", columnList = "created_by, status, updated_at"),
    @Index(name = "idx_batch_course", columnList = "course_id"),
    @Index(name = "idx_batch_status", columnList = "status")
})
public class Batch extends AuditModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "batch_id")
    private Long batchId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id", referencedColumnName = "course_id")
    private Course course;

    @Column(name = "name", nullable = false, length = 255)
    private String name;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exam_location_id", referencedColumnName = "exam_location_id")
    private ExamLocation examLocation;

    @Column(name = "max_learners")
    private Integer maxLearners;

    @Builder.Default
    @Column(name = "current_learners", nullable = false, columnDefinition = "INT DEFAULT 0")
    private Integer currentLearners = 0;

    @Column(name = "start_date")
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Column(name = "note", columnDefinition = "TEXT")
    private String note;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 50)
    private BatchStatus status;

    @Column(name = "rejection_note", length = 1000)
    private String rejectionNote;

    /** Danh sách yêu cầu cập nhật metadata (shadow table) */
    @OneToMany(mappedBy = "batch", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<BatchUpdateRequest> updateRequests;

    /** Danh sách học viên trong lớp */
    @OneToMany(mappedBy = "batch", cascade = CascadeType.ALL, orphanRemoval = false, fetch = FetchType.LAZY)
    @Builder.Default
    private List<Enrollment> enrollments = new ArrayList<>();
}