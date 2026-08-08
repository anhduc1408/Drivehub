package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import vn.sep490.backend.enums.CourseCategory;
import vn.sep490.backend.enums.PaymentPlanType;
import vn.sep490.backend.enums.RegistrationStatus;
import vn.sep490.backend.enums.ProfileStatus;
import vn.sep490.backend.enums.LearnerCourseStatus;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;

@Entity
@Table(name = "enrollments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Enrollment extends AuditModel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "enrollment_id")
    private Long enrollmentId;

    // --- Core Relationships ---
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "learner_id", referencedColumnName = "user_id", nullable = false)
    private User learner;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id", referencedColumnName = "course_id", nullable = false)
    private Course course;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sale_id", referencedColumnName = "user_id")
    private User sale;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "batch_id", referencedColumnName = "batch_id")
    private Batch batch;

    @Enumerated(EnumType.STRING)
    @Column(name = "category", nullable = false)
    private CourseCategory category;

    // --- Payment Info (From Registration) ---
    @Enumerated(EnumType.STRING)
    @Column(name = "payment_plan_type", length = 50)
    @Builder.Default
    private PaymentPlanType paymentPlanType = PaymentPlanType.INSTALLMENT;

    @Column(name = "first_payment_date")
    private LocalDate firstPaymentDate;

    // TODO: Consider if we need RegistrationStatus here or merge it with LearningStatus
    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", length = 50)
    private RegistrationStatus paymentStatus;

    @OneToMany(mappedBy = "enrollment", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<RegistrationFeePlan> feePlans = new ArrayList<>();

    // --- Document & Profile Info (From CourseEnrollment) ---
    @Column(name = "medical_exam_date")
    @Temporal(TemporalType.DATE)
    private Date medicalExamDate;

    @Column(name = "medical_status")
    private String medicalStatus; // MEDICAL_MISSING, MEDICAL_VALID

    @Column(name = "request_theory_exemption")
    @Builder.Default
    private boolean requestTheoryExemption = false;

    @Column(name = "gplx_img_enc", columnDefinition = "TEXT")
    private String gplxImgEnc;



    @Column(name = "legal_snapshot", length = 64)
    private String legalSnapshot; // SHA-256 hash

    @Column(name = "image_quality_flag")
    private String imageQualityFlag;

    @Column(name = "rejection_reason", columnDefinition = "TEXT")
    private String rejectionReason;

    // --- Statuses (From CourseEnrollment & LearnerCourse) ---
    @Enumerated(EnumType.STRING)
    @Column(name = "profile_status")
    @Builder.Default
    private ProfileStatus profileStatus = ProfileStatus.DRAFTING;

    @Column(name = "enrolled_at")
    private LocalDate enrolledAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "learning_status", length = 50)
    @Builder.Default
    private LearnerCourseStatus learningStatus = LearnerCourseStatus.ACTIVE;
}
