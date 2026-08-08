package vn.sep490.backend.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import vn.sep490.backend.dto.request.CourseEnrollRequest;
import vn.sep490.backend.dto.response.CourseEnrollResponse;
import vn.sep490.backend.service.EnrollmentService;
import vn.sep490.backend.service.OtpService;

import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
public class OrderControllerTest {

    private MockMvc mockMvc;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Mock
    private EnrollmentService enrollmentService;

    @Mock
    private OtpService otpService;

    @InjectMocks
    private OrderController orderController;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(orderController).build();
    }

    @Test
    void sendOtp_Success() throws Exception {
        Map<String, String> request = Map.of("email", "test@test.com");
        
        org.mockito.Mockito.doNothing().when(otpService).sendOtp("test@test.com");
        
        mockMvc.perform(post("/api/v1/orders/send-otp")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.result").value("Gửi OTP thành công!"));
    }

    @Test
    void submitOrder_Success() throws Exception {
        CourseEnrollRequest request = new CourseEnrollRequest(1L, "test@test.com", "0987654321", "User Test", "123456", List.of(1L), null, vn.sep490.backend.enums.PaymentMethod.PAYOS);
        CourseEnrollResponse response = new CourseEnrollResponse("12345678", "http://checkout.url", java.math.BigDecimal.valueOf(1000000L));

        when(enrollmentService.enrollCourse(any(CourseEnrollRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/v1/orders/submit")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.result.orderCode").value("12345678"))
                .andExpect(jsonPath("$.result.checkoutUrl").value("http://checkout.url"));
    }
}
