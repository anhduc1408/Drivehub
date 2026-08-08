package vn.sep490.backend.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import vn.sep490.backend.dto.response.TuitionResponse;
import vn.sep490.backend.service.TuitionService;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest(TuitionController.class)
@AutoConfigureMockMvc
class TuitionControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private TuitionService tuitionService;

    @MockBean
    private org.springframework.data.redis.core.StringRedisTemplate stringRedisTemplate;

    @Test
    @WithMockUser(username = "test@example.com")
    void getMyTuition_ReturnsSuccess() throws Exception {
        TuitionResponse mockResponse = new TuitionResponse(
                new BigDecimal("15000000"),
                new BigDecimal("5000000"),
                new BigDecimal("10000000"),
                null,
                true,
                false,
                List.of());

        when(tuitionService.getMyTuition()).thenReturn(mockResponse);

        mockMvc.perform(get("/api/v1/tuitions/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.result.totalTuition").value(15000000))
                .andExpect(jsonPath("$.result.amountPaid").value(5000000))
                .andExpect(jsonPath("$.result.remainingDebt").value(10000000))
                .andExpect(jsonPath("$.result.isOverdue").value(true));
    }

    @Test
    void getMyTuition_Unauthenticated_ReturnsUnauthorized() throws Exception {
        mockMvc.perform(get("/api/v1/tuitions/me"))
                .andExpect(status().isUnauthorized());
    }
}
