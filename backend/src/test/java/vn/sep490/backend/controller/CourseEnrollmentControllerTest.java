package vn.sep490.backend.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import vn.sep490.backend.dto.request.EnrollmentSubmitRequest;
import vn.sep490.backend.dto.response.EnrollmentResponse;
import vn.sep490.backend.enums.CourseCategory;
import vn.sep490.backend.service.CourseEnrollmentService;

import java.util.Date;

import static org.mockito.ArgumentMatchers.any;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = CourseEnrollmentController.class)
@AutoConfigureMockMvc(addFilters = false)
class CourseEnrollmentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private CourseEnrollmentService courseEnrollmentService;

    @MockBean
    private vn.sep490.backend.service.OpenCvValidationService openCvValidationService;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void submitEnrollment_ValidRequest_ReturnsOk() throws Exception {
        EnrollmentSubmitRequest request = new EnrollmentSubmitRequest(
                1L, CourseCategory.A1, "vneid", "front", "back",
                "signature", new Date(), false, null, false
        );

        EnrollmentResponse response = new EnrollmentResponse(
                1L, 1L, "A1 Course", CourseCategory.A1, "PENDING_SALE_REVIEW",
                "MEDICAL_VALID", "2024-01-01", false, "hash", 1L, 0, null, null, true, true, true, true, true, null
        );

        Mockito.when(courseEnrollmentService.submitEnrollment(any(), any(EnrollmentSubmitRequest.class), any()))
                .thenReturn(response);

        mockMvc.perform(post("/api/v1/enrollments/submit")
                        .requestAttr("userId", 1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.message").value("Enrollment submitted successfully"))
                .andExpect(jsonPath("$.result.courseName").value("A1 Course"));
    }

    @Test
    void submitEnrollment_MissingFields_ReturnsBadRequest() throws Exception {
        // Missing fullName and cccdNumber
        EnrollmentSubmitRequest request = new EnrollmentSubmitRequest(
                null, null, "", "", "",
                "", null, false, null, false
        );

        mockMvc.perform(post("/api/v1/enrollments/submit")
                        .requestAttr("userId", 1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }
}
