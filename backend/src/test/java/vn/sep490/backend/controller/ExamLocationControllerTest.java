// backend/src/test/java/vn/sep490/backend/controller/ExamLocationControllerTest.java
package vn.sep490.backend.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import vn.sep490.backend.config.CustomJwtDecoder;
import vn.sep490.backend.dto.request.ExamLocationRequest;
import vn.sep490.backend.dto.response.ExamLocationResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.service.ExamLocationService;

import java.time.LocalDateTime;
import java.util.Collections;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = ExamLocationController.class)
@AutoConfigureMockMvc(addFilters = false)
class ExamLocationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private ExamLocationService examLocationService;

    @MockBean
    private CustomJwtDecoder customJwtDecoder;

    @MockBean
    private org.springframework.data.redis.core.StringRedisTemplate stringRedisTemplate;

    private ExamLocationResponse responseDto;

    @BeforeEach
    void setUp() {
        responseDto = new ExamLocationResponse(
                1L,
                "Sân thi số 1",
                "Hà Nội",
                "https://google.com/maps/place/1",
                "image1.png",
                "ACTIVE",
                LocalDateTime.now(),
                LocalDateTime.now(),
                "admin",
                "admin",
                true
        );
    }

    @Test
    void create_success() throws Exception {
        ExamLocationRequest request = new ExamLocationRequest(
                "Sân thi số 1",
                "Hà Nội",
                "https://google.com/maps/place/1",
                "image1.png",
                "ACTIVE"
        );

        when(examLocationService.create(any(ExamLocationRequest.class))).thenReturn(responseDto);

        mockMvc.perform(post("/api/v1/exam-locations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.result.name").value("Sân thi số 1"))
                .andExpect(jsonPath("$.message").value("Thêm sân thi thành công."));
    }

    @Test
    void create_invalidRequest_validationFails() throws Exception {
        // Name is blank, map URL is invalid
        ExamLocationRequest request = new ExamLocationRequest(
                "",
                "",
                "invalid-url",
                "image1.png",
                "ACTIVE"
        );

        mockMvc.perform(post("/api/v1/exam-locations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void update_success() throws Exception {
        ExamLocationRequest request = new ExamLocationRequest(
                "Sân thi số 1",
                "Hà Nội",
                "https://google.com/maps/place/1",
                "image1.png",
                "ACTIVE"
        );

        when(examLocationService.update(eq(1L), any(ExamLocationRequest.class))).thenReturn(responseDto);

        mockMvc.perform(put("/api/v1/exam-locations/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.result.name").value("Sân thi số 1"))
                .andExpect(jsonPath("$.message").value("Cập nhật thành công."));
    }

    @Test
    void toggleStatus_success() throws Exception {
        when(examLocationService.toggleStatus(eq(1L))).thenReturn(responseDto);

        mockMvc.perform(put("/api/v1/exam-locations/1/toggle-status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Cập nhật trạng thái thành công."));
    }

    @Test
    void delete_success() throws Exception {
        mockMvc.perform(delete("/api/v1/exam-locations/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Xóa sân thi thành công."));
    }

    @Test
    void getById_success() throws Exception {
        when(examLocationService.getById(eq(1L))).thenReturn(responseDto);

        mockMvc.perform(get("/api/v1/exam-locations/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.result.name").value("Sân thi số 1"));
    }

    @Test
    void getAll_success() throws Exception {
        PageResponse<ExamLocationResponse> pageResponse = new PageResponse<>();
        pageResponse.setData(Collections.singletonList(responseDto));
        pageResponse.setPageNumber(1);
        pageResponse.setPageSize(10);
        pageResponse.setTotalElements(1);
        pageResponse.setTotalPages(1);

        when(examLocationService.getAll(any(), any(), any())).thenReturn(pageResponse);

        mockMvc.perform(get("/api/v1/exam-locations")
                        .param("search", "Sân thi")
                        .param("status", "ACTIVE")
                        .param("page", "1")
                        .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.result.data[0].name").value("Sân thi số 1"));
    }
}
