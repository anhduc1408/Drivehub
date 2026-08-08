package vn.sep490.backend.dto.response;

import vn.sep490.backend.enums.CourseCategory;
import lombok.Builder;

import java.util.List;

@Builder
public record EnrollmentContextResponse(
    Long targetCourseId,
    CourseCategory targetClassType,
    EnrollmentResponse prefillData,
    EnrollmentResponse existingEnrollment,
    // Danh sách toàn bộ các khóa học đã đăng ký (dùng để hiển thị tab selector)
    List<RegistrationSummary> registrations
) {
    /** Tóm tắt thông tin 1 khóa học đã đăng ký */
    public record RegistrationSummary(
        Long courseId,
        String courseName,
        CourseCategory category,
        // null nếu chưa nộp hồ sơ; có giá trị nếu đã có hồ sơ (kể cả DRAFTING)
        EnrollmentResponse existingEnrollment
    ) {}
}
