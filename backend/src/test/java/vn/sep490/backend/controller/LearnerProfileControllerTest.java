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

import vn.sep490.backend.dto.request.ProfileApproveRequest;
import vn.sep490.backend.dto.request.ProfileRejectRequest;
import vn.sep490.backend.dto.response.LearnerProfileResponse;
import vn.sep490.backend.enums.ProfileStatus;
import vn.sep490.backend.service.LearnerProfileService;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = LearnerProfileController.class)
@AutoConfigureMockMvc(addFilters = false)
public class LearnerProfileControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private LearnerProfileService learnerProfileService;

    @Autowired
    private ObjectMapper objectMapper;

    private LearnerProfileResponse mockResponse;

    @BeforeEach
    void setUp() {
        mockResponse = new LearnerProfileResponse(1, null, null, null, null, null, null, null, null, null, null, null, null, null, 0, false, ProfileStatus.APPROVED_IDENTITY, null, 2);
    }

    @Test
    void testGetProfile_Success() throws Exception {
        when(learnerProfileService.getProfile(1)).thenReturn(mockResponse);

        mockMvc.perform(get("/api/v1/profiles/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.learnerProfileId").value(1));
    }

    @Test
    void testApproveProfile_Success() throws Exception {
        ProfileApproveRequest request = new ProfileApproveRequest(1, "http://temp.img", null, null, null, null);
        when(learnerProfileService.approveProfile(eq(1), any(ProfileApproveRequest.class))).thenReturn(mockResponse);

        mockMvc.perform(post("/api/v1/profiles/1/approve")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.learnerProfileId").value(1));
    }

    @Test
    void testRejectProfile_Success() throws Exception {
        ProfileRejectRequest request = new ProfileRejectRequest("Invalid", 1);
        LearnerProfileResponse rejectResponse = new LearnerProfileResponse(1, null, null, null, null, null, null, null, null, null, null, null, null, null, 0, false, ProfileStatus.REJECTED, "Invalid", 2);
        when(learnerProfileService.rejectProfile(eq(1), any(ProfileRejectRequest.class))).thenReturn(rejectResponse);

        mockMvc.perform(post("/api/v1/profiles/1/reject")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.profileStatus").value("REJECTED"));
    }
}
