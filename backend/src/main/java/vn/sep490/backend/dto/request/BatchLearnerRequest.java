package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotEmpty;
import java.util.List;

/**
 * DTO cho thêm học viên vào lớp (UC-10).
 * Chứa danh sách ID LearnerCourse đủ điều kiện.
 */
public record BatchLearnerRequest(
    @NotEmpty(message = "Danh sách học viên không được rỗng")
    List<Long> learnerCourseIds
) {}
