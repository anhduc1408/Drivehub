// c:\Code\DoAn\backend\src\test\java\vn\sep490\backend\controller\LatePaymentRequestControllerTest.java
package vn.sep490.backend.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import vn.sep490.backend.dto.request.LatePaymentRequestDto;
import vn.sep490.backend.dto.request.RejectLatePaymentRequestDto;
import vn.sep490.backend.dto.response.LatePaymentResponseDto;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.service.LatePaymentRequestService;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(LatePaymentRequestController.class)
@AutoConfigureMockMvc
class LatePaymentRequestControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private LatePaymentRequestService latePaymentRequestService;

    @Test
    @WithMockUser(username = "learner@example.com")
    void createRequest_ReturnsSuccess() throws Exception {
        LatePaymentRequestDto dto = new LatePaymentRequestDto(100L, LocalDate.now().plusDays(5), "Reason standard description");
        LatePaymentResponseDto mockResponse = new LatePaymentResponseDto(
                500L, "Nguyen Van A", "Học phí đợt 1", new BigDecimal("10000000"),
                LocalDate.now().plusDays(1), LocalDate.now().plusDays(5), "Reason standard description",
                "PENDING", LocalDateTime.now(), null
        );

        when(latePaymentRequestService.createRequest(any(LatePaymentRequestDto.class))).thenReturn(mockResponse);

        mockMvc.perform(post("/api/v1/late-payment-requests")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dto)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.message").value("Tạo yêu cầu gia hạn học phí thành công"))
                .andExpect(jsonPath("$.result.latePaymentRequestId").value(500))
                .andExpect(jsonPath("$.result.learnerName").value("Nguyen Van A"))
                .andExpect(jsonPath("$.result.status").value("PENDING"));
    }

    @Test
    @WithMockUser(username = "learner@example.com")
    void getMyRequests_ReturnsSuccess() throws Exception {
        LatePaymentResponseDto mockResponse = new LatePaymentResponseDto(
                500L, "Nguyen Van A", "Học phí đợt 1", new BigDecimal("10000000"),
                LocalDate.now().plusDays(1), LocalDate.now().plusDays(5), "Reason standard description",
                "PENDING", LocalDateTime.now(), null
        );

        PageResponse<LatePaymentResponseDto> pageResponse = new PageResponse<>();
        pageResponse.setPageNumber(1);
        pageResponse.setPageSize(10);
        pageResponse.setTotalElements(1L);
        pageResponse.setTotalPages(1);
        pageResponse.setData(List.of(mockResponse));

        when(latePaymentRequestService.getMyRequests(any())).thenReturn(pageResponse);

        mockMvc.perform(get("/api/v1/late-payment-requests/my")
                        .param("page", "1")
                        .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.result.data[0].latePaymentRequestId").value(500))
                .andExpect(jsonPath("$.result.data[0].status").value("PENDING"));
    }

    @Test
    void getMyRequests_Unauthenticated_ReturnsUnauthorized() throws Exception {
        mockMvc.perform(get("/api/v1/late-payment-requests/my"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(username = "manager@example.com", roles = {"MANAGER"})
    void getAllRequests_AsManager_ReturnsSuccess() throws Exception {
        LatePaymentResponseDto mockResponse = new LatePaymentResponseDto(
                500L, "Nguyen Van A", "Học phí đợt 1", new BigDecimal("10000000"),
                LocalDate.now().plusDays(1), LocalDate.now().plusDays(5), "Reason standard description",
                "PENDING", LocalDateTime.now(), null
        );

        PageResponse<LatePaymentResponseDto> pageResponse = new PageResponse<>();
        pageResponse.setPageNumber(1);
        pageResponse.setPageSize(10);
        pageResponse.setTotalElements(1L);
        pageResponse.setTotalPages(1);
        pageResponse.setData(List.of(mockResponse));

        when(latePaymentRequestService.getAllRequests(any())).thenReturn(pageResponse);

        mockMvc.perform(get("/api/v1/late-payment-requests")
                        .param("page", "1")
                        .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.result.data[0].latePaymentRequestId").value(500));
    }

    @Test
    @WithMockUser(username = "manager@example.com", roles = {"MANAGER"})
    void approveRequest_AsManager_ReturnsSuccess() throws Exception {
        LatePaymentResponseDto mockResponse = new LatePaymentResponseDto(
                500L, "Nguyen Van A", "Học phí đợt 1", new BigDecimal("10000000"),
                LocalDate.now().plusDays(1), LocalDate.now().plusDays(5), "Reason standard description",
                "APPROVED", LocalDateTime.now(), null
        );

        when(latePaymentRequestService.approveRequest(500L)).thenReturn(mockResponse);

        mockMvc.perform(put("/api/v1/late-payment-requests/500/approve")
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.message").value("Đã chấp thuận yêu cầu gia hạn"))
                .andExpect(jsonPath("$.result.status").value("APPROVED"));
    }

    @Test
    @WithMockUser(username = "manager@example.com", roles = {"MANAGER"})
    void rejectRequest_AsManager_ReturnsSuccess() throws Exception {
        RejectLatePaymentRequestDto dto = new RejectLatePaymentRequestDto("No reason to delay");
        LatePaymentResponseDto mockResponse = new LatePaymentResponseDto(
                500L, "Nguyen Van A", "Học phí đợt 1", new BigDecimal("10000000"),
                LocalDate.now().plusDays(1), LocalDate.now().plusDays(5), "Reason standard description",
                "REJECTED", LocalDateTime.now(), "No reason to delay"
        );

        when(latePaymentRequestService.rejectRequest(eq(500L), any(RejectLatePaymentRequestDto.class))).thenReturn(mockResponse);

        mockMvc.perform(put("/api/v1/late-payment-requests/500/reject")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dto)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.message").value("Đã từ chối yêu cầu gia hạn"))
                .andExpect(jsonPath("$.result.status").value("REJECTED"))
                .andExpect(jsonPath("$.result.rejectReason").value("No reason to delay"));
    }
}
