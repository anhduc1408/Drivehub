// backend/src/main/java/vn/sep490/backend/controller/PublicCourseController.java
package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Min;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.PublicCourseCardResponse;
import vn.sep490.backend.dto.response.PublicCourseDetailResponse;
import vn.sep490.backend.service.CourseService;

import java.math.BigDecimal;

/**
 * UC-06: Public Course Catalog & Detail.
 * All endpoints under /api/public/** are permit-all (configured in SecurityConfig).
 * No authentication token is required.
 *
 * BR-1: Service layer enforces status = PUBLISHED filter.
 * BR-2: Service layer enforces liveCourse IS NULL (live record only).
 * BR-3: Pagination defaults: page=1, size=12, sort=createdAt,desc.
 * BR-4: ctaAction metadata resolved by PublicCourseMapper via SecurityContextHolder.
 * Ex-1: Non-published / missing course -> 404 (COURSE_NOT_FOUND via AppException).
 * Ex-3: Rate limiting applied at gateway/Spring Security filter level.
 */
@RestController
@RequestMapping("/api/public/courses")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Validated
@Tag(name = "Public Course API", description = "Danh mục khóa học công khai (UC-06)")
public class PublicCourseController {

    CourseService courseService;

    /**
     * GET /api/public/courses
     * Alt-1: keyword search + price range filter.
     * Alt-2: Pagination via page / size params.
     * Alt-3: Empty state handled by service returning empty page.
     *
     * @param page     1-indexed page number (default 1, min 1)
     * @param size     page size (default 12, min 1)
     * @param keyword  optional search keyword (name / description)
     * @param minCost  optional minimum total cost filter (VND)
     * @param maxCost  optional maximum total cost filter (VND)
     */
    @Operation(summary = "Lấy danh sách khóa học công khai (catalog)")
    @GetMapping
    public ApiResponse<PageResponse<PublicCourseCardResponse>> getCatalog(
            @Parameter(description = "Số trang (bắt đầu từ 1)")
            @RequestParam(defaultValue = "1") @Min(1) int page,

            @Parameter(description = "Số lượng bản ghi mỗi trang (mặc định 12)")
            @RequestParam(defaultValue = "12") @Min(1) int size,

            @Parameter(description = "Từ khóa tìm kiếm (tên / mô tả khóa học)")
            @RequestParam(required = false) String keyword,

            @Parameter(description = "Học phí tối thiểu (VND)")
            @RequestParam(required = false) BigDecimal minCost,

            @Parameter(description = "Học phí tối đa (VND)")
            @RequestParam(required = false) BigDecimal maxCost,
            
            @Parameter(description = "Hạng xe")
            @RequestParam(required = false) vn.sep490.backend.enums.CourseCategory category) {

        // BR-3: default sort = createdAt DESC
        Pageable pageable = PageRequest.of(page - 1, size, Sort.by(Sort.Direction.DESC, "createdAt"));

        return ApiResponse.<PageResponse<PublicCourseCardResponse>>builder()
                .result(courseService.getPublicCatalog(keyword, category, minCost, maxCost, pageable))
                .build();
    }

    /**
     * GET /api/public/courses/{id}
     * Returns full course detail for a single PUBLISHED live course.
     * Ex-1: Returns 404 when course is not PUBLISHED or does not exist.
     */
    @Operation(summary = "Lấy chi tiết khóa học công khai")
    @GetMapping("/{id}")
    public ApiResponse<PublicCourseDetailResponse> getCourseDetail(
            @Parameter(description = "ID của khóa học")
            @PathVariable Long id) {

        return ApiResponse.<PublicCourseDetailResponse>builder()
                .result(courseService.getPublicCourseDetail(id))
                .build();
    }
}
