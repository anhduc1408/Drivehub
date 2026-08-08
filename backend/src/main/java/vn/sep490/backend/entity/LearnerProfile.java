package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;
import vn.sep490.backend.enums.ProfileStatus;

import java.util.ArrayList;
import java.util.List;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LearnerProfile extends AuditModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "learner_profile_id")
    private int learnerProfileId;

    @Column(name = "cccd_front_image_url")
    private String cccdFrontImageUrl;

    @Column(name = "cccd_back_image_url")
    private String cccdBackImageUrl;

    @Column(name = "vneid_img_enc", columnDefinition = "TEXT")
    private String vneidImgEnc;

    @Column(name = "cccd_front_enc", columnDefinition = "TEXT")
    private String cccdFrontEnc;

    @Column(name = "cccd_back_enc", columnDefinition = "TEXT")
    private String cccdBackEnc;

    @Column(name = "signature_img_enc", columnDefinition = "TEXT")
    private String signatureImgEnc;

    @Column(name = "portrait_img_enc", columnDefinition = "TEXT")
    private String portraitImgEnc;

    @Column(name = "cccd_number")
    private String cccdNumber;

    @Column(name = "health_certificate_image_url")
    private String healthCertificateImageUrl;

    @Column(name="photo_url")
    private String photoUrl;

    @Column(name = "practice_quota")
    private int practiceQuota;

    @Column(name = "used_slots")
    private int usedSlots;

    @Column(name = "is_dat_completed", nullable = false)
    @Builder.Default
    private boolean isDatCompleted = false;



    @Column(name = "rejection_reason")
    private String rejectionReason;

    @OneToOne
    @JoinColumn(name = "user_id", referencedColumnName = "user_id")
    private User user;

    @ManyToOne
    @JoinColumn(name = "sale_id", referencedColumnName = "user_id")
    private User sale;

}
