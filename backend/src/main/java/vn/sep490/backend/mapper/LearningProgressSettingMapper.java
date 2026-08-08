package vn.sep490.backend.mapper;

import org.springframework.stereotype.Component;
import vn.sep490.backend.dto.request.ProgressSettingRequest;
import vn.sep490.backend.dto.response.ProgressSettingResponse;
import vn.sep490.backend.entity.LearningProgressSetting;

import java.util.List;
import java.util.stream.Collectors;

@Component
public class LearningProgressSettingMapper {

    public LearningProgressSetting toEntity(ProgressSettingRequest request) {
        if (request == null) return null;
        return LearningProgressSetting.builder()
                .name(request.name())
                .build();
    }

    public ProgressSettingResponse toResponse(LearningProgressSetting entity) {
        if (entity == null) return null;
        return new ProgressSettingResponse(
                entity.getProgressSettingId(),
                entity.getName(),
                entity.isActive()
        );
    }

    public List<ProgressSettingResponse> toResponseList(List<LearningProgressSetting> entities) {
        if (entities == null) return null;
        return entities.stream().map(this::toResponse).collect(Collectors.toList());
    }
}
