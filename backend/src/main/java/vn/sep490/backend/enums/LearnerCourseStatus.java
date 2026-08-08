// d:\SE_GRA_ELE\drivehub\backend\src\main\java\vn\sep490\backend\enums\LearnerCourseStatus.java
package vn.sep490.backend.enums;

/**
 * Trạng thái của học viên trong một khóa học (LearnerCourse).
 */
public enum LearnerCourseStatus {
    /** Đang học */
    ACTIVE,
    /** Đã hoàn thành */
    COMPLETED,
    /** Đã bị hủy / rút lui */
    CANCELLED,
    /** Tạm dừng */
    SUSPENDED
}
