// d:\SE_GRA_ELE\drivehub\backend\src\main\java\vn\sep490\backend\dto\response\LearnerBookingContextResponse.java
package vn.sep490.backend.dto.response;

import lombok.Builder;

@Builder
public record LearnerBookingContextResponse(
    Long courseId,
    String courseName,
    String courseCategory,
    String serviceName,
    Integer practiceQuota,
    Integer usedSlots,
    Integer presentCount,
    Integer absentCount,
    Integer instructorId,
    String instructorName,
    String instructorAvatarUrl,
    String instructorPhone,
    String instructorEmail
) {}
