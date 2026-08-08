package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;
import vn.sep490.backend.enums.CourseStatus;
import vn.sep490.backend.enums.CourseEditStatus;

import java.math.BigDecimal;
import java.util.List;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "courses", indexes = {
    @Index(name = "idx_creator_status_updated", columnList = "created_by, status, updated_at")
})
public class Course extends AuditModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "course_id")
    private Long courseId;

    @Enumerated(EnumType.STRING)
    @Column(name = "category", nullable = false)
    private vn.sep490.backend.enums.CourseCategory category;

    @Column(name = "name", nullable = false, length = 255)
    private String name;

    @Column(name = "description", nullable = false, length = 255)
    private String description;

    @Column(name = "content", columnDefinition = "TEXT")
    private String content;

    @Column(name = "duration", length = 100)
    private String duration;

    @Column(name = "total_cost", precision = 12, scale = 2)
    private BigDecimal totalCost;

    @Column(name = "image", length = 255)
    private String image;

    @Column(name = "note", columnDefinition = "TEXT")
    private String note;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", columnDefinition = "VARCHAR(50)")
    private CourseStatus status;

    @Enumerated(EnumType.STRING)
    @Column(name = "edit_status", length = 50)
    private CourseEditStatus editStatus = CourseEditStatus.NONE;

    @Column(name = "deactivation_reason", columnDefinition = "TEXT")
    private String deactivationReason;

    @Column(name = "rejection_note", length = 1000)
    private String rejectionNote;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "live_course_id")
    private Course liveCourse;

    @OneToMany(mappedBy = "liveCourse", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Course> shadowDrafts;

    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<CourseFeeBatch> feeBatches;

    /** Danh sách học viên đã tham gia khóa học này (quan hệ N-N qua Enrollment) */
    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL, orphanRemoval = false, fetch = FetchType.LAZY)
    private List<Enrollment> enrollments;
}