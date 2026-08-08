package vn.sep490.backend.service;

import vn.sep490.backend.dto.request.CourseEnrollRequest;
import vn.sep490.backend.dto.response.CourseEligibilityResponse;
import vn.sep490.backend.dto.response.CourseEnrollResponse;
import vn.sep490.backend.entity.Transaction;

public interface EnrollmentService {
    CourseEnrollResponse enrollCourse(CourseEnrollRequest request);
    void confirmEnrollment(Transaction transaction, boolean isLate);
    CourseEligibilityResponse checkEligibility(Long courseId);
}
