package vn.sep490.backend.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import vn.sep490.backend.dto.request.RejectCancelRequest;
import vn.sep490.backend.dto.response.CancelRequestResponse;
import vn.sep490.backend.exception.GlobalExceptionHandler;
import vn.sep490.backend.service.CancelRequestService;

import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class CancelRequestControllerTest {

    private MockMvc mockMvc;

    @Mock
    private CancelRequestService cancelRequestService;

    @InjectMocks
    private CancelRequestController cancelRequestController;

    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(cancelRequestController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
        objectMapper = new ObjectMapper();
    }

    @Test
    void getPendingRequests_Success() throws Exception {
        CancelRequestResponse responseData = CancelRequestResponse.builder().cancelRequestId(1L).build();
        when(cancelRequestService.getPendingRequests(0, 10)).thenReturn(new PageImpl<>(List.of(responseData)));

        mockMvc.perform(get("/api/v1/cancellations/pending")
                .param("page", "0")
                .param("size", "10")
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.result.data[0].cancelRequestId").value(1));
    }

    @Test
    void approveCancelRequest_Success() throws Exception {
        CancelRequestResponse responseData = CancelRequestResponse.builder().cancelRequestId(1L).status("APPROVED").build();
        when(cancelRequestService.approveCancelRequest(1L)).thenReturn(responseData);

        mockMvc.perform(patch("/api/v1/cancellations/1/approve")
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.result.status").value("APPROVED"));
    }

    @Test
    void rejectCancelRequest_Success() throws Exception {
        RejectCancelRequest request = RejectCancelRequest.builder().reason("Reason").build();
        CancelRequestResponse responseData = CancelRequestResponse.builder().cancelRequestId(1L).status("REJECTED").build();
        when(cancelRequestService.rejectCancelRequest(1L, "Reason")).thenReturn(responseData);

        mockMvc.perform(patch("/api/v1/cancellations/1/reject")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.result.status").value("REJECTED"));
    }

    @Test
    void rejectCancelRequest_ValidationError() throws Exception {
        RejectCancelRequest request = RejectCancelRequest.builder().reason("").build();

        mockMvc.perform(patch("/api/v1/cancellations/1/reject")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(1049)); // REJECT_REASON_REQUIRED
    }
}
