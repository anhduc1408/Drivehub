package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "exam_result_details")
public class ExamResultDetail extends AuditModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "exam_result_detail_id")
    private Long examResultDetailId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exam_result_id", referencedColumnName = "exam_result_id", nullable = false)
    private ExamResult examResult;

    // Mã câu hỏi trỏ ra hệ thống Bank API hoặc JSON ngoài
    @Column(name = "external_question_id", length = 100, nullable = false)
    private String externalQuestionId;

    @Column(name = "selected_answer", columnDefinition = "TEXT")
    private String selectedAnswer;

    @Column(name = "is_correct")
    private Boolean isCorrect;

    @Column(name = "is_critical")
    @Builder.Default
    private Boolean isCritical = false;
}