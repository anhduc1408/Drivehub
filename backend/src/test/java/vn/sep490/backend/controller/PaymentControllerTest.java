// c:/Code/DoAn/backend/src/test/java/vn/sep490/backend/controller/PaymentControllerTest.java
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
import vn.sep490.backend.dto.request.RejectOfflinePaymentRequest;
import vn.sep490.backend.dto.response.OfflineTransactionResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.service.PaymentService;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collections;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(PaymentController.class)
@AutoConfigureMockMvc
class PaymentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private PaymentService paymentService;

    @MockBean
    private org.springframework.data.redis.core.StringRedisTemplate stringRedisTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @WithMockUser(username = "manager@test.com", roles = {"MANAGER"})
    void getPendingOfflinePayments_ReturnsSuccess() throws Exception {
        OfflineTransactionResponse mockResponse = new OfflineTransactionResponse(
                1L, "TX_1", BigDecimal.TEN, "Info", "Content", "PENDING", "CASH", "url", "John", "john@test.com", "Plan 1", LocalDateTime.now()
        );
        PageResponse<OfflineTransactionResponse> pageResponse = new PageResponse<>();
        pageResponse.setPageNumber(1);
        pageResponse.setPageSize(10);
        pageResponse.setTotalPages(1);
        pageResponse.setTotalElements(1);
        pageResponse.setData(Collections.singletonList(mockResponse));

        when(paymentService.getPendingOfflinePayments(any())).thenReturn(pageResponse);

        mockMvc.perform(get("/api/v1/payments/offline/pending")
                        .param("page", "1")
                        .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.result.data[0].transactionId").value(1))
                .andExpect(jsonPath("$.result.data[0].learnerName").value("John"));
    }

    @Test
    @WithMockUser(username = "manager@test.com", roles = {"MANAGER"})
    void approveOfflinePayment_ReturnsSuccess() throws Exception {
        doNothing().when(paymentService).approveOfflinePayment(1L);

        mockMvc.perform(post("/api/v1/payments/offline/1/approve")
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.message").value("Duyệt thanh toán thành công."));
    }

    @Test
    @WithMockUser(username = "manager@test.com", roles = {"MANAGER"})
    void rejectOfflinePayment_ReturnsSuccess() throws Exception {
        RejectOfflinePaymentRequest request = new RejectOfflinePaymentRequest("Image is not clear");

        doNothing().when(paymentService).rejectOfflinePayment(1L, "Image is not clear");

        mockMvc.perform(post("/api/v1/payments/offline/1/reject")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.message").value("Đã từ chối thanh toán và gửi email cho học viên."));
    }

    @Test
    @WithMockUser(username = "manager@test.com", roles = {"MANAGER"})
    void rejectOfflinePayment_InvalidRequest_ReturnsBadRequest() throws Exception {
        RejectOfflinePaymentRequest request = new RejectOfflinePaymentRequest("");

        mockMvc.perform(post("/api/v1/payments/offline/1/reject")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }
}
