// backend/src/main/java/vn/sep490/backend/dto/response/PublicCourseDetailResponse.java
package vn.sep490.backend.dto.response;

import java.math.BigDecimal;
import java.util.List;

/**
 * Full detail DTO for a single published course detail page (UC-06, Step 6.0.4).
 * Fields:
 * - All content fields rendered for the public page.
 * - feeBatches: the installment payment schedule.
 * - ctaAction: dynamic Call-To-Action metadata for BR-4 (rendered by Frontend based on Role).
 *   Possible values: "REGISTER", "VIEW_SCHEDULE", "MANAGE", "APPROVE_CENTER", "DISABLED"
 * BR-1: Only returned when main_status = PUBLISHED.
 * BR-2: Always fetched from the Live record (liveCourse IS NULL), shadow drafts are ignored.
 */
public record PublicCourseDetailResponse(
        Long courseId,
        String name,
        String description,
        String content,
        String duration,
        BigDecimal totalCost,
        String image,
        String note,
        List<PublicFeeBatchResponse> feeBatches,
        String ctaAction,
        vn.sep490.backend.enums.CourseCategory category
) {}
