// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\mapper\LearningLocationMapper.java
package vn.sep490.backend.mapper;

import org.springframework.stereotype.Component;
import vn.sep490.backend.dto.request.LearningLocationRequest;
import vn.sep490.backend.dto.response.LearningLocationResponse;
import vn.sep490.backend.entity.LearningLocation;

@Component
public class LearningLocationMapper {

    public LearningLocation toEntity(LearningLocationRequest request) {
        if (request == null) {
            return null;
        }

        return LearningLocation.builder()
                .areaName(request.areaName() != null ? request.areaName().trim() : null)
                .yardName(request.yardName() != null ? request.yardName().trim() : null)
                .address(request.address())
                .googleMapUrl(request.googleMapUrl())
                .morningShift(request.morningShift())
                .afternoonShift(request.afternoonShift())
                .build();
    }

    public LearningLocationResponse toResponse(LearningLocation entity) {
        if (entity == null) {
            return null;
        }

        return new LearningLocationResponse(
                entity.getLearningLocationId(),
                entity.getAreaName(),
                entity.getYardName(),
                entity.getAddress(),
                entity.getGoogleMapUrl(),
                entity.getMorningShift() != null ? entity.getMorningShift() : "07:00 - 12:00",
                entity.getAfternoonShift() != null ? entity.getAfternoonShift() : "13:00 - 18:00",
                entity.getCreatedAt(),
                entity.getUpdatedAt(),
                entity.getCreatedBy(),
                entity.getUpdatedBy(),
                entity.getIsActive()
        );
    }

    public void updateEntityFromRequest(LearningLocationRequest request, LearningLocation entity) {
        if (request == null || entity == null) {
            return;
        }

        if (request.areaName() != null) {
            entity.setAreaName(request.areaName().trim());
        }
        if (request.yardName() != null) {
            entity.setYardName(request.yardName().trim());
        }
        if (request.address() != null) {
            entity.setAddress(request.address());
        }
        if (request.googleMapUrl() != null) {
            entity.setGoogleMapUrl(request.googleMapUrl());
        }
        if (request.morningShift() != null) {
            entity.setMorningShift(request.morningShift());
        }
        if (request.afternoonShift() != null) {
            entity.setAfternoonShift(request.afternoonShift());
        }
    }
}
