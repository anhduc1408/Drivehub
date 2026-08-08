// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\dto\request\InstructorAssignmentRequest.java
package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotNull;

public record InstructorAssignmentRequest(
    @NotNull(message = "INSTRUCTOR_ID_REQUIRED")
    Integer instructorId,

    @NotNull(message = "COURSE_ID_REQUIRED")
    Long courseId
) {}
