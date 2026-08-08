package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;
import java.util.ArrayList;
import java.util.List;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "exam_results")
public class ExamResult extends AuditModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "exam_result_id")
    private Long examResultId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "learner_id", referencedColumnName = "user_id", nullable = false)
    private User learner;

    @Column(name = "category", length = 100)
    private String category;

    @Column(name = "total_questions")
    private Integer totalQuestions;

    @Column(name = "correct_answers")
    private Integer correctAnswers;

    @Column(name = "score")
    private Integer score;

    @Column(name = "duration")
    private Integer duration; // Lưu bằng giây (VD: 1320 = 22 phút)

    @Column(name = "is_passed")
    private Boolean isPassed;

    @Column(name = "failed_by_critical")
    @Builder.Default
    private Boolean failedByCritical = false;

    @Column(name = "answers_json", columnDefinition = "TEXT")
    private String answersJson;
}