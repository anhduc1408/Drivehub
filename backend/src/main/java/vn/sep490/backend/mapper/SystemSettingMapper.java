// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\mapper\SystemSettingMapper.java
package vn.sep490.backend.mapper;

import org.springframework.stereotype.Component;
import vn.sep490.backend.dto.request.SystemSettingRequest;
import vn.sep490.backend.dto.response.SystemSettingResponse;
import vn.sep490.backend.entity.SystemSetting;

import java.util.List;
import java.util.stream.Collectors;

@Component
public class SystemSettingMapper {

    public SystemSetting toEntity(SystemSettingRequest request) {
        if (request == null) return null;
        return SystemSetting.builder()
                .settingKey(request.settingKey())
                .settingValue(request.settingValue())
                .description(request.description())
                .build();
    }

    public SystemSettingResponse toResponse(SystemSetting entity) {
        if (entity == null) return null;
        return new SystemSettingResponse(
                entity.getSettingKey(),
                entity.getSettingValue(),
                entity.getDescription()
        );
    }

    public List<SystemSettingResponse> toResponseList(List<SystemSetting> entities) {
        if (entities == null) return null;
        return entities.stream().map(this::toResponse).collect(Collectors.toList());
    }
}
