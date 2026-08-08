// src/test/java/vn/sep490/backend/service/impl/PublicCourseServiceTest.java
package vn.sep490.backend.service.impl;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.response.PublicCourseCardResponse;
import vn.sep490.backend.dto.response.PublicCourseDetailResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.entity.Course;
import vn.sep490.backend.enums.CourseStatus;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.mapper.CourseMapper;
import vn.sep490.backend.mapper.PublicCourseMapper;
import vn.sep490.backend.repository.CourseRepository;
import vn.sep490.backend.service.EmailService;

import jakarta.validation.Validator;
import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Unit tests for UC-06 service methods: getPublicCatalog &
 * getPublicCourseDetail.
 * Uses @ExtendWith(MockitoExtension) — no Spring context, fully isolated.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("UC-06 - PublicCourse Service Tests")
class PublicCourseServiceTest {

        @Mock
        private CourseRepository courseRepository;
        @Mock
        private CourseMapper courseMapper;
        @Mock
        private PublicCourseMapper publicCourseMapper;
        @Mock
        private Validator validator;
        @Mock
        private EmailService emailService;

        @InjectMocks
        private CourseServiceImpl courseService;

        private Course publishedLiveCourse;

        @BeforeEach
        void setUp() {
                publishedLiveCourse = new Course();
                publishedLiveCourse.setCourseId(10L);
                publishedLiveCourse.setName("Khóa học B2 Tiêu chuẩn");
                publishedLiveCourse.setDescription("Mô tả ngắn");
                publishedLiveCourse.setStatus(CourseStatus.PUBLISHED);
                publishedLiveCourse.setTotalCost(BigDecimal.valueOf(14_500_000));
                publishedLiveCourse.setDuration("3.5 tháng");
                publishedLiveCourse.setFeeBatches(Collections.emptyList());
        }

        // ─── getPublicCatalog ──────────────────────────────────────────────────────

        @Test
        @DisplayName("BR-1/BR-2/BR-3: Catalog returns paginated PUBLISHED courses")
        void getPublicCatalog_Success_ReturnsPublishedPage() {
                Pageable pageable = PageRequest.of(0, 12);
                Page<Course> page = new PageImpl<>(List.of(publishedLiveCourse), pageable, 1);

                PublicCourseCardResponse card = new PublicCourseCardResponse(
                                10L, "Khóa học B2 Tiêu chuẩn", "Mô tả ngắn", null, "3.5 tháng", BigDecimal.valueOf(14_500_000), 0, vn.sep490.backend.enums.CourseCategory.B);

                when(courseRepository.findPublishedCatalog(isNull(), eq(vn.sep490.backend.enums.CourseCategory.B), isNull(), isNull(), eq(pageable)))
                                .thenReturn(page);
                when(publicCourseMapper.toCardResponse(publishedLiveCourse)).thenReturn(card);

                PageResponse<PublicCourseCardResponse> result = courseService.getPublicCatalog(null, vn.sep490.backend.enums.CourseCategory.B, null, null, pageable);

                assertNotNull(result);
                assertEquals(1, result.totalElements);
                assertEquals(1, result.data.size());
                assertEquals(10L, result.data.get(0).courseId());
                assertEquals("Khóa học B2 Tiêu chuẩn", result.data.get(0).name());
        }

        @Test
        @DisplayName("BR-3: Blank keyword is sanitised to null before repository call")
        void getPublicCatalog_BlankKeyword_SanitisedToNull() {
                Pageable pageable = PageRequest.of(0, 12);
                Page<Course> emptyPage = new PageImpl<>(Collections.emptyList());

                when(courseRepository.findPublishedCatalog(isNull(), eq(vn.sep490.backend.enums.CourseCategory.B), isNull(), isNull(), eq(pageable)))
                                .thenReturn(emptyPage);

                PageResponse<PublicCourseCardResponse> result = courseService.getPublicCatalog("   ", vn.sep490.backend.enums.CourseCategory.B, null, null, pageable);

                assertNotNull(result);
                assertEquals(0, result.totalElements);
                // Verify keyword was sanitised (null passed to repo, not the blank string)
                verify(courseRepository).findPublishedCatalog(isNull(), eq(vn.sep490.backend.enums.CourseCategory.B), isNull(), isNull(), eq(pageable));
        }

        @Test
        @DisplayName("BR-3: Price range filters are forwarded to repository")
        void getPublicCatalog_WithPriceRange_ForwardsFiltersToRepo() {
                Pageable pageable = PageRequest.of(0, 12);
                BigDecimal minCost = BigDecimal.valueOf(10_000_000);
                BigDecimal maxCost = BigDecimal.valueOf(20_000_000);
                Page<Course> page = new PageImpl<>(List.of(publishedLiveCourse));

                PublicCourseCardResponse card = new PublicCourseCardResponse(
                                10L, "Khóa học B2 Tiêu chuẩn", "Mô tả ngắn", null, "3.5 tháng", BigDecimal.valueOf(14_500_000), 0, vn.sep490.backend.enums.CourseCategory.B);

                when(courseRepository.findPublishedCatalog(isNull(), eq(vn.sep490.backend.enums.CourseCategory.B), eq(minCost), eq(maxCost), eq(pageable)))
                                .thenReturn(page);
                when(publicCourseMapper.toCardResponse(any())).thenReturn(card);

                PageResponse<PublicCourseCardResponse> result = courseService.getPublicCatalog(null, vn.sep490.backend.enums.CourseCategory.B, minCost, maxCost, pageable);

                assertNotNull(result);
                assertEquals(1, result.data.size());
                verify(courseRepository).findPublishedCatalog(isNull(), eq(vn.sep490.backend.enums.CourseCategory.B), eq(minCost), eq(maxCost), eq(pageable));
        }

        @Test
        @DisplayName("Alt-3: Empty state - returns empty page, no exception thrown")
        void getPublicCatalog_NoResults_ReturnsEmptyPage() {
                Pageable pageable = PageRequest.of(0, 12);
                when(courseRepository.findPublishedCatalog(any(), eq(vn.sep490.backend.enums.CourseCategory.B), any(), any(), any()))
                                .thenReturn(new PageImpl<>(Collections.emptyList()));

                PageResponse<PublicCourseCardResponse> result = courseService.getPublicCatalog("nonexistent keyword", vn.sep490.backend.enums.CourseCategory.B, null, null, pageable);

                assertNotNull(result);
                assertEquals(0, result.totalElements);
                assertTrue(result.data.isEmpty());
        }

        // ─── getPublicCourseDetail ─────────────────────────────────────────────────

        @Test
        @DisplayName("BR-1/BR-2: Detail returns full course when PUBLISHED and live")
        void getPublicCourseDetail_Success_ReturnsDetail() {
                PublicCourseDetailResponse detail = new PublicCourseDetailResponse(
                                10L, "Khóa học B2 Tiêu chuẩn", "Mô tả ngắn", "Nội dung chi tiết", "3.5 tháng", BigDecimal.valueOf(14_500_000), null, "Lưu ý", Collections.emptyList(), "REGISTER", vn.sep490.backend.enums.CourseCategory.B);

                when(courseRepository.findPublishedById(10L)).thenReturn(Optional.of(publishedLiveCourse));
                when(publicCourseMapper.toDetailResponse(publishedLiveCourse)).thenReturn(detail);

                PublicCourseDetailResponse result = courseService.getPublicCourseDetail(10L);

                assertNotNull(result);
                assertEquals(10L, result.courseId());
                assertEquals("Khóa học B2 Tiêu chuẩn", result.name());
                assertEquals("REGISTER", result.ctaAction());
        }

        @Test
        @DisplayName("Ex-1 (BR-08): 404 thrown when course not PUBLISHED (not found in repo)")
        void getPublicCourseDetail_NotPublished_Throws404() {
                // findPublishedById returns empty when status != PUBLISHED or is shadow draft
                when(courseRepository.findPublishedById(99L)).thenReturn(Optional.empty());

                AppException ex = assertThrows(AppException.class,
                                () -> courseService.getPublicCourseDetail(99L));

                assertEquals(ErrorCode.COURSE_NOT_FOUND, ex.getErrorCode()); // COURSE_NOT_FOUND
                assertEquals(10023, ex.getErrorCode().getCode()); // COURSE_NOT_FOUND
                verify(publicCourseMapper, never()).toDetailResponse(any());
        }

        @Test
        @DisplayName("Ex-1 (BR-08): 404 thrown for DEACTIVATED course (repo returns empty)")
        void getPublicCourseDetail_Deactivated_Throws404() {
                when(courseRepository.findPublishedById(10L)).thenReturn(Optional.empty());

                assertThrows(AppException.class, () -> courseService.getPublicCourseDetail(10L));
        }

        @Test
        @DisplayName("BR-2: Shadow draft ID (liveCourse != null) is never returned by repo")
        void getPublicCourseDetail_ShadowDraftId_Throws404() {
                // The query enforces liveCourse IS NULL, so shadow drafts are never returned.
                // Simulate by having the repo return empty for the draft's id.
                when(courseRepository.findPublishedById(55L)).thenReturn(Optional.empty());

                assertThrows(AppException.class, () -> courseService.getPublicCourseDetail(55L));
                verify(publicCourseMapper, never()).toDetailResponse(any());
        }
}
