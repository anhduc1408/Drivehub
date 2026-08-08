// c:\Code\DoAn\backend\src\test\java\vn\sep490\backend\controller\SystemSettingControllerTest.java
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
import vn.sep490.backend.dto.request.SystemSettingRequest;
import vn.sep490.backend.dto.response.BulkCancelResponse;
import vn.sep490.backend.dto.response.SystemSettingResponse;
import vn.sep490.backend.service.SystemSettingService;

import java.util.Collections;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
public class SystemSettingControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private SystemSettingService systemSettingService;

    @Test
    @WithMockUser(username = "manager", roles = {"MANAGER"})
    void getAllSettings_Success() throws Exception {
        SystemSettingResponse response = new SystemSettingResponse("KEY", "VAL", "Desc");
        when(systemSettingService.getAllSettings()).thenReturn(Collections.singletonList(response));

        mockMvc.perform(get("/api/v1/manager/system-settings")
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result[0].settingKey").value("KEY"))
                .andExpect(jsonPath("$.result[0].settingValue").value("VAL"));
    }

    @Test
    @WithMockUser(username = "manager", roles = {"MANAGER"})
    void updateSetting_Success() throws Exception {
        SystemSettingRequest request = new SystemSettingRequest("KEY", "VAL", "Desc");
        SystemSettingResponse response = new SystemSettingResponse("KEY", "VAL", "Desc");
        when(systemSettingService.updateSetting(any(SystemSettingRequest.class))).thenReturn(response);

        mockMvc.perform(put("/api/v1/manager/system-settings")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.settingKey").value("KEY"))
                .andExpect(jsonPath("$.result.settingValue").value("VAL"));
    }

    @Test
    @WithMockUser(username = "manager", roles = {"MANAGER"})
    void cancelNextWeekBookings_Success() throws Exception {
        BulkCancelResponse response = new BulkCancelResponse("Đã hủy thành công 5 lịch", 5);
        when(systemSettingService.cancelNextWeekBookings()).thenReturn(response);

        mockMvc.perform(post("/api/v1/manager/system-settings/cancel-next-week")
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.cancelledCount").value(5))
                .andExpect(jsonPath("$.result.message").value("Đã hủy thành công 5 lịch"));
    }
}
