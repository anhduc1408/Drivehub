// src/test/java/vn/sep490/backend/controller/PublicCourseControllerTest.java
package vn.sep490.backend.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.PublicCourseCardResponse;
import vn.sep490.backend.dto.response.PublicCourseDetailResponse;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.service.CourseService;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * MockMvc tests for PublicCourseController (UC-06).
 * Security filters are DISABLED (addFilters=false) because these are public endpoints.
 * The permit-all config is integration-level concern tested via SecurityConfig integration tests.
 */
@WebMvcTest(PublicCourseController.class)
@AutoConfigureMockMvc(addFilters = false)
@DisplayName("UC-06 - PublicCourse Controller Tests")
class PublicCourseControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private CourseService courseService;

    // CustomJwtDecoder is a @Component that injects StringRedisTemplate for token blacklist checks.
    // Even with addFilters=false, @WebMvcTest still loads @Configuration beans (SecurityConfig)
    // which tries to create CustomJwtDecoder → requires this mock to prevent context failure.
    @MockBean
    private org.springframework.data.redis.core.StringRedisTemplate stringRedisTemplate;

    // ─── GET /api/public/courses ───────────────────────────────────────────────

    @Test
    @DisplayName("200 OK - catalog returns paginated card list")
    void getCatalog_Success_Returns200WithPage() throws Exception {
        PublicCourseCardResponse card = new PublicCourseCardResponse(
                1L, "Khóa học B2 Tiêu chuẩn", "Mô tả ngắn", "img.jpg", "3.5 tháng", BigDecimal.valueOf(14_500_000), 3, vn.sep490.backend.enums.CourseCategory.B);

        PageResponse<PublicCourseCardResponse> pageResp = new PageResponse<>();
        pageResp.pageNumber = 1;
        pageResp.pageSize = 12;
        pageResp.totalElements = 1;
        pageResp.totalPages = 1;
        pageResp.data = List.of(card);

        when(courseService.getPublicCatalog(isNull(), isNull(), isNull(), isNull(), any()))
                .thenReturn(pageResp);

        mockMvc.perform(get("/api/public/courses")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.result.data").isArray())
                .andExpect(jsonPath("$.result.data[0].courseId").value(1))
                .andExpect(jsonPath("$.result.data[0].name").value("Khóa học B2 Tiêu chuẩn"))
                .andExpect(jsonPath("$.result.totalElements").value(1));
    }

    @Test
    @DisplayName("Alt-3: 200 OK with empty array when no courses match")
    void getCatalog_EmptyState_Returns200WithEmptyArray() throws Exception {
        PageResponse<PublicCourseCardResponse> emptyPage = new PageResponse<>();
        emptyPage.pageNumber = 1;
        emptyPage.pageSize = 12;
        emptyPage.totalElements = 0;
        emptyPage.totalPages = 0;
        emptyPage.data = Collections.emptyList();

        when(courseService.getPublicCatalog(eq("nonexistent"), isNull(), isNull(), isNull(), any())).thenReturn(emptyPage);

        mockMvc.perform(get("/api/public/courses?keyword=nonexistent")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.data").isArray())
                .andExpect(jsonPath("$.result.data").isEmpty())
                .andExpect(jsonPath("$.result.totalElements").value(0));
    }

    @Test
    @DisplayName("BR-3: Catalog with keyword and price range filters - 200 OK")
    void getCatalog_WithFilters_Returns200() throws Exception {
        PageResponse<PublicCourseCardResponse> page = new PageResponse<>();
        page.data = Collections.emptyList();
        page.totalElements = 0;

        when(courseService.getPublicCatalog(eq("B2"), isNull(), any(), any(), any())).thenReturn(page);

        mockMvc.perform(get("/api/public/courses")
                        .param("keyword", "B2")
                        .param("minCost", "10000000")
                        .param("maxCost", "20000000"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result").exists());
    }

    @Test
    @DisplayName("No auth token required - public endpoints return 200 without Authorization header")
    void getCatalog_NoAuthToken_Returns200() throws Exception {
        PageResponse<PublicCourseCardResponse> page = new PageResponse<>();
        page.data = Collections.emptyList();
        page.totalElements = 0;

        when(courseService.getPublicCatalog(any(), any(), any(), any(), any())).thenReturn(page);

        // Perform request without any Authorization header — filters disabled
        mockMvc.perform(get("/api/public/courses"))
                .andExpect(status().isOk());
    }

    // ─── GET /api/public/courses/{id} ─────────────────────────────────────────

    @Test
    @DisplayName("200 OK - detail returns full course with ctaAction")
    void getCourseDetail_Success_Returns200() throws Exception {
        PublicCourseDetailResponse detail = new PublicCourseDetailResponse(
                10L, "Khóa học B2 Tiêu chuẩn", "Mô tả ngắn", "Nội dung chi tiết", "3.5 tháng", BigDecimal.valueOf(14_500_000), "img.jpg", "Lưu ý quan trọng", Collections.emptyList(), "REGISTER", vn.sep490.backend.enums.CourseCategory.B);

        when(courseService.getPublicCourseDetail(10L)).thenReturn(detail);

        mockMvc.perform(get("/api/public/courses/10")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.courseId").value(10))
                .andExpect(jsonPath("$.result.name").value("Khóa học B2 Tiêu chuẩn"))
                .andExpect(jsonPath("$.result.ctaAction").value("REGISTER"))
                .andExpect(jsonPath("$.result.feeBatches").isArray());
    }

    @Test
    @DisplayName("Ex-1 (BR-08): 404 when course not PUBLISHED")
    void getCourseDetail_NotPublished_Returns404() throws Exception {
        when(courseService.getPublicCourseDetail(99L))
                .thenThrow(new AppException(ErrorCode.COURSE_NOT_FOUND));

        mockMvc.perform(get("/api/public/courses/99")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value(10023));
    }

    @Test
    @DisplayName("Ex-1 (BR-08): 404 for DEACTIVATED course")
    void getCourseDetail_Deactivated_Returns404() throws Exception {
        when(courseService.getPublicCourseDetail(5L))
                .thenThrow(new AppException(ErrorCode.COURSE_NOT_FOUND));

        mockMvc.perform(get("/api/public/courses/5"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value(10023))
                .andExpect(jsonPath("$.message").value("Không tìm thấy khóa học"));
    }
}
