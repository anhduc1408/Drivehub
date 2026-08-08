package vn.sep490.backend.dto.response;

import vn.sep490.backend.enums.CourseCategory;

public record EnrollmentResponse(
    Long enrollmentId,
    Long courseId,
    String courseName,
    CourseCategory classType,
    String profileStatus,
    String medicalStatus,
    String medicalExamDate,
    boolean requestTheoryExemption,
    String legalSnapshot,
    Long masterProfileId,
    Integer version,
    String imageQualityFlag,
    java.time.LocalDateTime createdAt,
    Boolean hasCccdFront,
    Boolean hasCccdBack,
    Boolean hasVneid,
    Boolean hasGplx,
    Boolean hasSignature,
    String rejectionReason
) {}
