package vn.sep490.backend.service;

import vn.sep490.backend.dto.request.ProgressSettingRequest;
import vn.sep490.backend.dto.response.ProgressSettingResponse;

import java.util.List;

public interface LearningProgressSettingService {
    ProgressSettingResponse createSetting(ProgressSettingRequest request);
    ProgressSettingResponse updateSetting(Long id, ProgressSettingRequest request);
    void hideSetting(Long id);
    List<ProgressSettingResponse> getAllSettings();
    List<ProgressSettingResponse> getActiveSettings();
}
