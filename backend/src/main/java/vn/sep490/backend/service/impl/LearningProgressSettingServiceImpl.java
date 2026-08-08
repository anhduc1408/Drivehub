package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.ProgressSettingRequest;
import vn.sep490.backend.dto.response.ProgressSettingResponse;
import vn.sep490.backend.entity.LearningProgressSetting;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.LearningProgressSettingMapper;
import vn.sep490.backend.repository.LearningProgressSettingRepository;
import vn.sep490.backend.service.LearningProgressSettingService;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class LearningProgressSettingServiceImpl implements LearningProgressSettingService {

    private final LearningProgressSettingRepository settingRepository;
    private final LearningProgressSettingMapper settingMapper;

    @Override
    @Transactional
    public ProgressSettingResponse createSetting(ProgressSettingRequest request) {
        LearningProgressSetting setting = settingMapper.toEntity(request);
        setting.setActive(true);
        setting = settingRepository.save(setting);
        return settingMapper.toResponse(setting);
    }

    @Override
    @Transactional
    public ProgressSettingResponse updateSetting(Long id, ProgressSettingRequest request) {
        LearningProgressSetting setting = settingRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.PROGRESS_SETTING_NOT_FOUND));
        setting.setName(request.name());
        setting = settingRepository.save(setting);
        return settingMapper.toResponse(setting);
    }

    @Override
    @Transactional
    public void hideSetting(Long id) {
        LearningProgressSetting setting = settingRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.PROGRESS_SETTING_NOT_FOUND));
        setting.setActive(false);
        settingRepository.save(setting);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProgressSettingResponse> getAllSettings() {
        return settingMapper.toResponseList(settingRepository.findAll());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProgressSettingResponse> getActiveSettings() {
        return settingRepository.findAll().stream()
                .filter(LearningProgressSetting::isActive)
                .map(settingMapper::toResponse)
                .collect(Collectors.toList());
    }
}
