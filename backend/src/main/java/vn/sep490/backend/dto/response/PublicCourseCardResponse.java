// backend/src/main/java/vn/sep490/backend/dto/response/PublicCourseCardResponse.java
package vn.sep490.backend.dto.response;

import java.math.BigDecimal;

/**
 * Lightweight DTO for the public course catalog grid/list view (UC-06, Step 6.0.2).
 * Contains only the fields needed for a course card: image, name, duration, totalCost.
 * BR-1: Only PUBLISHED courses are mapped to this DTO.
 * BR-2: Data is always taken from the Live record, never from a shadow draft.
 */
public record PublicCourseCardResponse(
        Long courseId,
        String name,
        String description,
        String image,
        String duration,
        BigDecimal totalCost,
        int feeBatchCount,
        vn.sep490.backend.enums.CourseCategory category
) {}
