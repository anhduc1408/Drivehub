package vn.sep490.backend.service;

import org.springframework.data.domain.Pageable;
import org.springframework.web.multipart.MultipartFile;
import vn.sep490.backend.dto.request.CourseRequest;
import vn.sep490.backend.dto.response.CourseResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.PublicCourseCardResponse;
import vn.sep490.backend.dto.response.PublicCourseDetailResponse;

import java.math.BigDecimal;

public interface CourseService {
    CourseResponse createCourse(CourseRequest request, MultipartFile image);
    CourseResponse updateCourse(Long courseId, CourseRequest request, MultipartFile image);
    CourseResponse getCourseById(Long courseId);
    PageResponse<CourseResponse> getCourses(Pageable pageable, String search, String status, String editStatus, vn.sep490.backend.enums.CourseCategory category);
    PageResponse<CourseResponse> getPendingApprovals(Pageable pageable, String type);
    CourseResponse reviewCourse(Long courseId, vn.sep490.backend.dto.request.CourseReviewRequest request);
    void cancelApproval(Long courseId);
    void discardDraft(Long courseId);
    void requestDeactivate(Long courseId, vn.sep490.backend.dto.request.CourseDeactivateRequest request);
    void deleteCourse(Long courseId);

    // ─── UC-06: Public Catalog ────────────────────────────────────────────────
    /**
     * BR-1/BR-2/BR-3: Returns paginated PUBLISHED live courses matching keyword
     * and optional price range filters.
     */
    PageResponse<PublicCourseCardResponse> getPublicCatalog(
            String keyword, vn.sep490.backend.enums.CourseCategory category, BigDecimal minCost, BigDecimal maxCost, Pageable pageable);

    /**
     * BR-1/BR-2: Returns full detail for a single PUBLISHED live course.
     * Throws 404 (AppException) when not found or not PUBLISHED.
     */
    PublicCourseDetailResponse getPublicCourseDetail(Long courseId);
}

