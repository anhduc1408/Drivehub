package vn.sep490.backend.mapper;

import org.springframework.stereotype.Component;
import vn.sep490.backend.dto.request.ExamLocationRequest;
import vn.sep490.backend.dto.response.ExamLocationResponse;
import vn.sep490.backend.entity.ExamLocation;
import vn.sep490.backend.enums.ExamLocationStatus;

@Component
public class ExamLocationMapper {

    public ExamLocation toEntity(ExamLocationRequest request) {
        if (request == null) {
            return null;
        }

        ExamLocation.ExamLocationBuilder builder = ExamLocation.builder()
                .name(request.name() != null ? request.name().trim() : null)
                .address(request.address())
                .googleMapUrl(request.googleMapUrl())
                .image(request.image());

        if (request.status() != null) {
            builder.status(ExamLocationStatus.valueOf(request.status()));
        } else {
            builder.status(ExamLocationStatus.ACTIVE);
        }

        return builder.build();
    }

    public ExamLocationResponse toResponse(ExamLocation entity) {
        if (entity == null) {
            return null;
        }

        return new ExamLocationResponse(
                entity.getExamLocationId(),
                entity.getName(),
                entity.getAddress(),
                entity.getGoogleMapUrl(),
                entity.getImage(),
                entity.getStatus() != null ? entity.getStatus().name() : null,
                entity.getCreatedAt(),
                entity.getUpdatedAt(),
                entity.getCreatedBy(),
                entity.getUpdatedBy(),
                entity.getIsActive()
        );
    }

    public void updateEntityFromRequest(ExamLocationRequest request, ExamLocation entity) {
        if (request == null || entity == null) {
            return;
        }

        if (request.name() != null) {
            entity.setName(request.name().trim());
        }
        if (request.address() != null) {
            entity.setAddress(request.address());
        }
        if (request.googleMapUrl() != null) {
            entity.setGoogleMapUrl(request.googleMapUrl());
        }
        if (request.image() != null) {
            entity.setImage(request.image());
        }
        if (request.status() != null) {
            entity.setStatus(ExamLocationStatus.valueOf(request.status()));
        }
    }
}
