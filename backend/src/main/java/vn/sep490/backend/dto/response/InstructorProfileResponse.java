// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\dto\response\InstructorProfileResponse.java
package vn.sep490.backend.dto.response;

public record InstructorProfileResponse(
    Long instructorProfileId,
    Integer instructorId,
    String instructorName,
    String instructorEmail,
    Long courseId,
    String courseName,
    Long learningLocationId,
    String learningLocationName,
    String instructorAvatarUrl,
    String instructorPhone
) {}
