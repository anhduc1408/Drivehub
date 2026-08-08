package vn.sep490.backend.dto.response;

import vn.sep490.backend.enums.ProfileStatus;

public record LearnerProfileResponse(
    int learnerProfileId,
    String learnerName,
    String submittedAt,
    String classType,
    String vneidImage,
    String cccdFrontImage,
    String cccdBackImage,
    String signatureImage,
    String portraitImage,
    String gplxImage,
    String medicalExamDate,
    String cccdNumber,
    String dob,
    String address,
    int profileScore,
    boolean isDatCompleted,
    ProfileStatus profileStatus,
    String rejectionReason,
    Integer version
) {}
