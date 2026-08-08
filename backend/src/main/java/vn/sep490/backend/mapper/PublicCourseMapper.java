// backend/src/main/java/vn/sep490/backend/mapper/PublicCourseMapper.java
package vn.sep490.backend.mapper;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import vn.sep490.backend.dto.response.PublicCourseCardResponse;
import vn.sep490.backend.dto.response.PublicCourseDetailResponse;
import vn.sep490.backend.dto.response.PublicFeeBatchResponse;
import vn.sep490.backend.entity.Course;
import vn.sep490.backend.entity.CourseFeeBatch;

import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Read-only mapper for UC-06 public catalog views.
 *
 * BR-2: Always maps from the Live record. Shadow drafts are NEVER passed here.
 * BR-4: Resolves the ctaAction string based on the caller's role:
 *        - Anonymous / USER      -> "REGISTER"
 *        - LEARNER               -> "VIEW_SCHEDULE"
 *        - MANAGER               -> "MANAGE"
 *        - OWNER                 -> "APPROVE_CENTER"
 *        - INSTRUCTOR / SALE     -> "DISABLED"
 */
@Component
public class PublicCourseMapper {

    // --- Card (catalog) -------------------------------------------------------

    public PublicCourseCardResponse toCardResponse(Course course) {
        if (course == null) return null;
        int batchCount = course.getFeeBatches() != null ? course.getFeeBatches().size() : 0;
        return new PublicCourseCardResponse(
                course.getCourseId(),
                course.getName(),
                course.getDescription(),
                course.getImage(),
                course.getDuration(),
                course.getTotalCost(),
                batchCount,
                course.getCategory()
        );
    }

    // --- Detail ---------------------------------------------------------------

    public PublicCourseDetailResponse toDetailResponse(Course course) {
        if (course == null) return null;

        List<PublicFeeBatchResponse> batches = mapBatches(course.getFeeBatches());
        String ctaAction = resolveCtaAction();

        return new PublicCourseDetailResponse(
                course.getCourseId(),
                course.getName(),
                course.getDescription(),
                course.getContent(),
                course.getDuration(),
                course.getTotalCost(),
                course.getImage(),
                course.getNote(),
                batches,
                ctaAction,
                course.getCategory()
        );
    }

    // --- Helpers --------------------------------------------------------------

    private List<PublicFeeBatchResponse> mapBatches(List<CourseFeeBatch> batches) {
        if (batches == null || batches.isEmpty()) return Collections.emptyList();
        return batches.stream()
                .map(b -> new PublicFeeBatchResponse(b.getCourseFeeBatchId(), b.getName(), b.getCost(), b.getDuration()))
                .collect(Collectors.toList());
    }

    /**
     * BR-4: Determine the CTA action from the caller's Spring Security roles.
     * Falls back to "REGISTER" for unauthenticated users (Guest).
     */
    private String resolveCtaAction() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            return "REGISTER";
        }

        boolean isOwner = auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_OWNER"));
        if (isOwner) return "APPROVE_CENTER";

        boolean isManager = auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_MANAGER"));
        if (isManager) return "MANAGE";

        boolean isLearner = auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_LEARNER"));
        if (isLearner) return "VIEW_SCHEDULE";

        boolean isInstructorOrSale = auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_INSTRUCTOR")
                            || a.getAuthority().equals("ROLE_SALE"));
        if (isInstructorOrSale) return "DISABLED";

        // Default: regular USER or unrecognised role -> allow registration
        return "REGISTER";
    }
}
