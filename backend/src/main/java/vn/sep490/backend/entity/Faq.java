package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;
import vn.sep490.backend.enums.FaqStatus;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "faqs")
public class Faq extends AuditModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "faq_id")
    private Long faqId;

    @Column(name = "name", length = 100)
    private String name;

    @Column(name = "question", columnDefinition = "TEXT", nullable = false)
    private String question;

    @Column(name = "answer", columnDefinition = "LONGTEXT")
    private String answer;

    @Column(name = "category", length = 100)
    private String category;

    private int viewCount;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by_sale_id", referencedColumnName = "user_id")
    private User reviewedBySale;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "answered_by_manager_id", referencedColumnName = "user_id")
    private User answeredByManager;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 50)
    @Builder.Default
    private FaqStatus status = FaqStatus.PENDING_REVIEW;
}