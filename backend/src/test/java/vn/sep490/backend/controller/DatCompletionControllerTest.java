// c:/Code/DoAn/backend/src/test/java/vn/sep490/backend/controller/DatCompletionControllerTest.java
package vn.sep490.backend.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import vn.sep490.backend.dto.request.DatCompletionRequestDto;
import vn.sep490.backend.dto.response.DatCompletionResponseDto;
import vn.sep490.backend.dto.response.LearnerSearchResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.service.DatCompletionService;

import java.util.Collections;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
public class DatCompletionControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private DatCompletionService datCompletionService;

    @Test
    @WithMockUser(username = "instructor", roles = {"INSTRUCTOR"})
    void searchLearner_Success() throws Exception {
        LearnerSearchResponse response = new LearnerSearchResponse(
                10, "Nguyễn Văn A", "learner@gmail.com", "0123", "http://avatar", 200L, 100L, "Hạng B2"
        );

        when(datCompletionService.searchLearner("10")).thenReturn(response);

        mockMvc.perform(get("/api/v1/dat-completion-requests/search-learner")
                .param("query", "10")
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.result.fullName").value("Nguyễn Văn A"))
                .andExpect(jsonPath("$.result.courseName").value("Hạng B2"));
    }

    @Test
    @WithMockUser(username = "instructor", roles = {"INSTRUCTOR"})
    void createRequest_Success() throws Exception {
        DatCompletionRequestDto request = new DatCompletionRequestDto(10, 200L, "Học viên hoàn thành 800km");
        DatCompletionResponseDto response = new DatCompletionResponseDto(
                500L, 1, "Thầy Hoàng", 10, "Nguyễn Văn A", "learner@gmail.com", "0123", 200L, "Hạng B2", "PENDING", null, null, "Học viên hoàn thành 800km", null, null
        );

        when(datCompletionService.createRequest(any(DatCompletionRequestDto.class))).thenReturn(response);

        mockMvc.perform(post("/api/v1/dat-completion-requests")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Gửi yêu cầu hoàn thành DAT thành công."))
                .andExpect(jsonPath("$.result.status").value("PENDING"));
    }

    @Test
    @WithMockUser(username = "instructor", roles = {"INSTRUCTOR"})
    void getInstructorRequests_Success() throws Exception {
        DatCompletionResponseDto item = new DatCompletionResponseDto(
                500L, 1, "Thầy Hoàng", 10, "Nguyễn Văn A", "learner@gmail.com", "0123", 200L, "Hạng B2", "PENDING", null, null, "Học viên hoàn thành 800km", null, null
        );
        PageResponse<DatCompletionResponseDto> pageResponse = new PageResponse<>();
        pageResponse.setPageNumber(1);
        pageResponse.setPageSize(10);
        pageResponse.setTotalPages(1);
        pageResponse.setTotalElements(1);
        pageResponse.setData(Collections.singletonList(item));

        when(datCompletionService.getInstructorRequests(any())).thenReturn(pageResponse);

        mockMvc.perform(get("/api/v1/dat-completion-requests/my")
                .param("page", "1")
                .param("size", "10")
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.result.data[0].learnerName").value("Nguyễn Văn A"));
    }
}
