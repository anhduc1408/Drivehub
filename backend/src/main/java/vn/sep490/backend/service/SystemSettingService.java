// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\service\SystemSettingService.java
package vn.sep490.backend.service;

import vn.sep490.backend.dto.request.SystemSettingRequest;
import vn.sep490.backend.dto.response.BulkCancelResponse;
import vn.sep490.backend.dto.response.SystemSettingResponse;

import java.util.List;

public interface SystemSettingService {
    List<SystemSettingResponse> getAllSettings();
    SystemSettingResponse updateSetting(SystemSettingRequest request);
    BulkCancelResponse cancelNextWeekBookings();
    String getSettingValue(String key, String defaultValue);
}
