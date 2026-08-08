// d:\SE_GRA_ELE\drivehub\backend\src\main\java\vn\sep490\backend\dto\response\HealthCheckupLearnerResponse.java
package vn.sep490.backend.dto.response;

import java.time.LocalDateTime;

/**
 * Response DTO for a single learner's health checkup record.
 * Carries the hidden updated_at for Optimistic Locking (UC-61).
 */
public record HealthCheckupLearnerResponse(
        Long enrollmentId,
        Integer userId,
        String fullName,
        String email,
        String phone,
        String cccdNumber,
        String classType,
        String medicalExamDate,   // formatted yyyy-MM-dd
        String medicalStatus,     // PENDING / VERIFIED / EXAM_SCHEDULED
        Long courseId,
        String courseName,
        LocalDateTime updatedAt,  // hidden field for optimistic lock version
        String avatarUrl          // profile picture of the learner
) {}
