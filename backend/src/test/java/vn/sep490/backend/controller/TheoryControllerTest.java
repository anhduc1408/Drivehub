// c:\Code\DoAn\backend\src\test\java\vn\sep490\backend\controller\TheoryControllerTest.java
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
import vn.sep490.backend.dto.request.ExamResultRequest;
import vn.sep490.backend.dto.response.ExamConfigResponse;
import vn.sep490.backend.dto.response.ExamResultResponse;
import vn.sep490.backend.service.TheoryService;

import java.time.LocalDateTime;
import java.util.Collections;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
public class TheoryControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private TheoryService theoryService;

    @Test
    @WithMockUser(username = "learner@gmail.com", roles = {"LEARNER"})
    void getMotorbikeQuestionIds_Success() throws Exception {
        when(theoryService.getMotorbikeQuestionIds()).thenReturn(Collections.singletonList(1));

        mockMvc.perform(get("/api/v1/theory/motorbike-question-ids")
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result[0]").value(1));
    }

    @Test
    @WithMockUser(username = "learner@gmail.com", roles = {"LEARNER"})
    void getExamConfig_Success() throws Exception {
        ExamConfigResponse response = new ExamConfigResponse(25, 19, 21, 25);
        when(theoryService.getExamConfig("A1")).thenReturn(response);

        mockMvc.perform(get("/api/v1/theory/exam-config/A1")
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.randomQuestions").value(25))
                .andExpect(jsonPath("$.result.timeLimit").value(19))
                .andExpect(jsonPath("$.result.passingScore").value(21));
    }

    @Test
    @WithMockUser(username = "learner@gmail.com", roles = {"LEARNER"})
    void submitExamResult_Success() throws Exception {
        ExamResultRequest request = new ExamResultRequest("A1", 25, 22, 22, 600, true, false, Collections.emptyList());
        ExamResultResponse response = new ExamResultResponse(
                10L, "A1", 25, 22, 22, 600, true, false, LocalDateTime.now()
        );
        when(theoryService.submitExamResult(any(ExamResultRequest.class), anyString())).thenReturn(response);

        mockMvc.perform(post("/api/v1/theory/exam-results")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.examResultId").value(10L))
                .andExpect(jsonPath("$.result.category").value("A1"))
                .andExpect(jsonPath("$.result.isPassed").value(true));
    }

    @Test
    @WithMockUser(username = "learner@gmail.com", roles = {"LEARNER"})
    void getExamHistory_Success() throws Exception {
        ExamResultResponse response = new ExamResultResponse(
                10L, "A1", 25, 22, 22, 600, true, false, LocalDateTime.now()
        );
        when(theoryService.getExamHistory(anyString())).thenReturn(Collections.singletonList(response));

        mockMvc.perform(get("/api/v1/theory/exam-results/history")
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result[0].examResultId").value(10L))
                .andExpect(jsonPath("$.result[0].category").value("A1"))
                .andExpect(jsonPath("$.result[0].isPassed").value(true));
    }

    @Test
    @WithMockUser(username = "learner@gmail.com", roles = {"LEARNER"})
    void getExamResult_Success() throws Exception {
        ExamResultResponse response = new ExamResultResponse(
                10L, "A1", 25, 22, 22, 600, true, false, LocalDateTime.now()
        );
        when(theoryService.getExamResult(any(Long.class), anyString())).thenReturn(response);

        mockMvc.perform(get("/api/v1/theory/exam-results/10")
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.examResultId").value(10L))
                .andExpect(jsonPath("$.result.category").value("A1"))
                .andExpect(jsonPath("$.result.isPassed").value(true));
    }
}
