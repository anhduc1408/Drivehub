package vn.sep490.backend.dto.request.validation;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import vn.sep490.backend.dto.request.EnrollmentSubmitRequest;
import vn.sep490.backend.enums.CourseCategory;

import java.time.LocalDate;
import java.time.ZoneId;

public class ValidEnrollmentProfileValidator implements ConstraintValidator<ValidEnrollmentProfile, EnrollmentSubmitRequest> {

    @Override
    public void initialize(ValidEnrollmentProfile constraintAnnotation) {
    }

    @Override
    public boolean isValid(EnrollmentSubmitRequest request, ConstraintValidatorContext context) {
        if (request == null) {
            return true;
        }

        // If saving as draft, skip mandatory checks
        if (request.isDraft()) {
            return true;
        }

        boolean isValid = true;
        context.disableDefaultConstraintViolation();

        if (request.classType() != null) {
            if (request.classType() == CourseCategory.A1 || request.classType() == CourseCategory.A) {
                // Medical Exam Date is mandatory and must be within last 6 months
                if (request.medicalExamDate() == null) {
                    context.buildConstraintViolationWithTemplate("Bắt buộc nhập ngày khám sức khỏe cho khóa xe máy")
                            .addPropertyNode("medicalExamDate")
                            .addConstraintViolation();
                    isValid = false;
                } else {
                    LocalDate examDate = request.medicalExamDate().toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
                    LocalDate today = LocalDate.now();
                    LocalDate sixMonthsAgo = today.minusMonths(6);

                    if (examDate.isAfter(today) || examDate.isBefore(sixMonthsAgo)) {
                        context.buildConstraintViolationWithTemplate("Ngày khám sức khỏe không hợp lệ (phải trong vòng 6 tháng qua và không được chọn ngày tương lai)")
                                .addPropertyNode("medicalExamDate")
                                .addConstraintViolation();
                        isValid = false;
                    }
                }
            }
        }

        // GPLX image presence is validated in the service layer where DB context is available
        // to check if an inherited/draft image already exists.

        return isValid;
    }
}
