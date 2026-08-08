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
@Table(
    name = "learner_progress",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_learner_progress",
            columnNames = {"learner_profile_id", "course_id", "progress_setting_id"}
        )
    }
)
public class LearnerProgress extends AuditModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "learner_progress_id")
    private Long learnerProgressId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "learner_profile_id", nullable = false)
    private LearnerProfile learnerProfile;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "progress_setting_id", nullable = false)
    private LearningProgressSetting progressSetting;
}
