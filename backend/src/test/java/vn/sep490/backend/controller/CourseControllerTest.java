package vn.sep490.backend.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import vn.sep490.backend.dto.request.CourseRequest;
import vn.sep490.backend.dto.response.CourseResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.service.CourseService;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(CourseController.class)
@AutoConfigureMockMvc
public class CourseControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private CourseService courseService;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private org.springframework.data.redis.core.StringRedisTemplate stringRedisTemplate;

    @Test
    @WithMockUser(username = "manager_user", roles = {"MANAGER"})
    void createCourse_Success() throws Exception {
        CourseRequest request = new CourseRequest(vn.sep490.backend.enums.CourseCategory.B, "Test Course", "Description", "Content", "30 days", new BigDecimal("20000"), "img", "note", "PENDING_APPROVAL", 0L, null);
        CourseResponse response = new CourseResponse(1L, vn.sep490.backend.enums.CourseCategory.B, "Test Course", "Test", "Test", "Test", java.math.BigDecimal.ZERO, "Test", "Test", "Test", null, null, null, "user", "user", null, null, null, null, 1, null, null, null);

        Mockito.when(courseService.createCourse(any(CourseRequest.class), any())).thenReturn(response);

        org.springframework.mock.web.MockMultipartFile dataFile = new org.springframework.mock.web.MockMultipartFile(
                "data", "", "application/json", objectMapper.writeValueAsString(request).getBytes());

        mockMvc.perform(multipart("/api/v1/courses")
                .file(dataFile)
                .with(csrf())
                .contentType(MediaType.MULTIPART_FORM_DATA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.name").value("Test Course"));
    }

    @Test
    @WithMockUser(username = "manager_user", roles = {"MANAGER"})
    void createCourse_ValidationError_Returns400() throws Exception {
        // Missing name and description to trigger validation error
        // But the new design relies on CourseService to throw IllegalArgumentException, which Controller doesn't validate directly with @Valid anymore
        // To test it we mock CourseService to throw Exception
        CourseRequest request = new CourseRequest(vn.sep490.backend.enums.CourseCategory.B, "", "", null, null, new BigDecimal("5000"), null, null, null, 0L, null);

        Mockito.when(courseService.createCourse(any(CourseRequest.class), any())).thenThrow(new IllegalArgumentException("Xin vui lòng điền vào tất cả các trường bắt buộc."));

        org.springframework.mock.web.MockMultipartFile dataFile = new org.springframework.mock.web.MockMultipartFile(
                "data", "", "application/json", objectMapper.writeValueAsString(request).getBytes());

        mockMvc.perform(multipart("/api/v1/courses")
                .file(dataFile)
                .with(csrf())
                .contentType(MediaType.MULTIPART_FORM_DATA))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").exists()); // Should have an error code from GlobalExceptionHandler
    }

    @Test
    @WithMockUser(username = "manager_user", roles = {"MANAGER"})
    void getCourses_Success() throws Exception {
        PageResponse<CourseResponse> pageResponse = new PageResponse<>();
        pageResponse.setData(List.of());
        pageResponse.setTotalElements(0);

        Mockito.when(courseService.getCourses(any(), any(), any(), any(), any())).thenReturn(pageResponse);

        mockMvc.perform(get("/api/v1/courses")
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.data").isArray());
    }

    @Test
    @WithMockUser(username = "owner_user", roles = {"OWNER"})
    void getPendingApprovals_Success() throws Exception {
        PageResponse<CourseResponse> pageResponse = new PageResponse<>();
        pageResponse.setData(List.of());
        pageResponse.setTotalElements(0);

        Mockito.when(courseService.getPendingApprovals(any(), eq("NEW"))).thenReturn(pageResponse);

        mockMvc.perform(get("/api/v1/courses/approvals?type=NEW")
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.data").isArray());
    }

    @Test
    @WithMockUser(username = "owner_user", roles = {"OWNER"})
    void reviewCourse_Success() throws Exception {
        vn.sep490.backend.dto.request.CourseReviewRequest request = new vn.sep490.backend.dto.request.CourseReviewRequest("APPROVE", null, 0L);
        CourseResponse response = new CourseResponse(1L, vn.sep490.backend.enums.CourseCategory.B, "Test", "Test", "Test", "Test", java.math.BigDecimal.ZERO, "Test", "Test", "PUBLISHED", null, null, null, "user", "user", null, null, null, null, 1, null, null, null);

        Mockito.when(courseService.reviewCourse(eq(1L), any())).thenReturn(response);

        mockMvc.perform(post("/api/v1/courses/1/review")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.status").value("PUBLISHED"));
    }
}
