package vn.sep490.backend.service;

import vn.sep490.backend.dto.request.EnrollmentSubmitRequest;
import vn.sep490.backend.dto.response.EnrollmentResponse;
import vn.sep490.backend.dto.response.EnrollmentContextResponse;
import java.util.Date;

public interface CourseEnrollmentService {
    EnrollmentResponse submitEnrollment(Integer userId, EnrollmentSubmitRequest request, String clientIp);
    java.util.List<EnrollmentResponse> getMyEnrollment(Integer userId);
    EnrollmentContextResponse getEnrollmentContext(Integer userId);
    EnrollmentResponse updateMedicalExamDate(Integer enrollmentId, Date medicalExamDate, Integer userId);
    String getMyImage(Integer userId, String type);
}
