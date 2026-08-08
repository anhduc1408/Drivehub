package vn.sep490.backend.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import vn.sep490.backend.dto.request.AssignSaleRequest;
import vn.sep490.backend.dto.request.CancelApprovalRequest;
import vn.sep490.backend.dto.response.ManagerProfileResponse;
import vn.sep490.backend.service.ProfileManagementService;
import vn.sep490.backend.exception.GlobalExceptionHandler;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ProfileManagementController.class)
@AutoConfigureMockMvc(addFilters = false) // disable security filters for unit test
public class ProfileManagementControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ProfileManagementService profileManagementService;

    @Autowired
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
    }

    @Test
    void delegateProfile_ValidRequest_ReturnsSuccess() throws Exception {
        AssignSaleRequest request = new AssignSaleRequest();
        request.setSaleId(2);
        request.setVersion(0);

        ManagerProfileResponse mockResponse = ManagerProfileResponse.builder()
                .learnerProfileId(1)
                .build();

        when(profileManagementService.delegateProfile(eq(1), any(), any(), any()))
                .thenReturn(mockResponse);

        mockMvc.perform(post("/api/manager/profiles/1/delegate")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void cancelApproval_ValidRequest_ReturnsSuccess() throws Exception {
        CancelApprovalRequest request = new CancelApprovalRequest();
        request.setRejectionReason("Not clear");
        request.setVersion(0);

        ManagerProfileResponse mockResponse = ManagerProfileResponse.builder()
                .learnerProfileId(1)
                .build();

        when(profileManagementService.cancelApproval(eq(1), any(), any(), any()))
                .thenReturn(mockResponse);

        mockMvc.perform(post("/api/manager/profiles/1/cancel-approval")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }
}
