package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import vn.sep490.backend.dto.request.validation.ValidEnrollmentProfile;
import vn.sep490.backend.enums.CourseCategory;
import java.util.Date;

@ValidEnrollmentProfile(message = "Profile data is invalid for the selected class type")
public record EnrollmentSubmitRequest(
    @NotNull(message = "Course ID is required")
    Long courseId,

    @NotNull(message = "Class type is required")
    CourseCategory classType,

    String vneidImgEnc,

    String cccdFrontEnc,

    String cccdBackEnc,

    String signatureImgEnc,

    Date medicalExamDate,

    boolean requestTheoryExemption,

    String gplxImgEnc,

    boolean isDraft
) {}
