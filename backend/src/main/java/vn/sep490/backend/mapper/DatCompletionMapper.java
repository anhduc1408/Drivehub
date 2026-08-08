// c:/Code/DoAn/backend/src/main/java/vn/sep490/backend/mapper/DatCompletionMapper.java
package vn.sep490.backend.mapper;

import org.springframework.stereotype.Component;
import vn.sep490.backend.dto.response.DatCompletionResponseDto;
import vn.sep490.backend.entity.DatCompletionRequest;

@Component
public class DatCompletionMapper {
    public DatCompletionResponseDto toResponseDto(DatCompletionRequest request) {
        if (request == null) return null;
        
        return new DatCompletionResponseDto(
            request.getDatCompletionRequestId(),
            request.getInstructor() != null ? request.getInstructor().getUserId() : null,
            request.getInstructor() != null ? request.getInstructor().getFullName() : null,
            request.getLearner() != null ? request.getLearner().getUserId() : null,
            request.getLearner() != null ? request.getLearner().getFullName() : null,
            request.getLearner() != null ? request.getLearner().getEmail() : null,
            request.getLearner() != null ? request.getLearner().getPhone() : null,
            request.getEnrollment() != null ? request.getEnrollment().getEnrollmentId() : null,
            request.getCourse() != null ? request.getCourse().getName() : null,
            request.getStatus() != null ? request.getStatus().name() : null,
            request.getReviewedBy() != null ? request.getReviewedBy().getFullName() : null,
            request.getApprovedAt(),
            request.getNote(),
            request.getRejectReason(),
            request.getCreatedAt()
        );
    }
}
