package vn.sep490.backend.mapper;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import vn.sep490.backend.dto.response.LearnerProfileResponse;
import vn.sep490.backend.entity.Enrollment;
import vn.sep490.backend.entity.LearnerProfile;
import vn.sep490.backend.utils.AesEncryptionUtil;

@Component
@RequiredArgsConstructor
public class LearnerProfileMapper {

    private final AesEncryptionUtil aesEncryptionUtil;

    public LearnerProfileResponse toResponse(Enrollment entity, LearnerProfile learnerProfile) {
        if (entity == null) {
            return null;
        }
        
        java.time.format.DateTimeFormatter formatter = java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy");
        String submittedAt = entity.getCreatedAt() != null ? entity.getCreatedAt().format(formatter) : "N/A";
        String learnerName = entity.getLearner() != null ? entity.getLearner().getFullName() : "N/A";
        String classType = entity.getCategory() != null ? entity.getCategory().name() : "N/A";

        return new LearnerProfileResponse(
            entity.getEnrollmentId().intValue(),
            learnerName,
            submittedAt,
            classType,
            learnerProfile != null ? aesEncryptionUtil.decryptAndLoadFile(learnerProfile.getVneidImgEnc()) : null,
            learnerProfile != null ? aesEncryptionUtil.decryptAndLoadFile(learnerProfile.getCccdFrontEnc()) : null,
            learnerProfile != null ? aesEncryptionUtil.decryptAndLoadFile(learnerProfile.getCccdBackEnc()) : null,
            learnerProfile != null ? aesEncryptionUtil.decryptAndLoadFile(learnerProfile.getSignatureImgEnc()) : null,
            learnerProfile != null && learnerProfile.getPortraitImgEnc() != null ? aesEncryptionUtil.decryptAndLoadFile(learnerProfile.getPortraitImgEnc()) : null, // portraitImage
            entity.getGplxImgEnc() != null ? aesEncryptionUtil.decryptAndLoadFile(entity.getGplxImgEnc()) : null,
            entity.getMedicalExamDate() != null ? new java.text.SimpleDateFormat("dd/MM/yyyy").format(entity.getMedicalExamDate()) : null,
            learnerProfile != null ? learnerProfile.getCccdNumber() : null, // cccdNumber
            entity.getLearner() != null && entity.getLearner().getDob() != null ? new java.text.SimpleDateFormat("dd/MM/yyyy").format(entity.getLearner().getDob()) : null, // dob
            entity.getLearner() != null ? entity.getLearner().getAddress() : null, // address
            0, // profileScore
            learnerProfile != null ? learnerProfile.isDatCompleted() : false, // isDatCompleted
            entity.getProfileStatus(),
            entity.getRejectionReason(),
            entity.getVersion()
        );
    }
}
