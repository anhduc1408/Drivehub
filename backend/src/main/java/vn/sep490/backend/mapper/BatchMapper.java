package vn.sep490.backend.mapper;

import org.springframework.stereotype.Component;
import vn.sep490.backend.dto.response.BatchResponse;
import vn.sep490.backend.entity.Batch;
import vn.sep490.backend.enums.BatchUpdateRequestStatus;
import vn.sep490.backend.repository.BatchUpdateRequestRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class BatchMapper {

    private final BatchUpdateRequestRepository updateRequestRepository;

    public BatchResponse toResponse(Batch batch) {
        String createdByName = null;
        String updatedByName = null;

        boolean hasPendingUpdate = updateRequestRepository
            .existsByBatch_BatchIdAndStatus(batch.getBatchId(), BatchUpdateRequestStatus.PENDING);

        return new BatchResponse(
            batch.getBatchId(),
            batch.getName(),
            batch.getCourse() != null ? batch.getCourse().getCourseId() : null,
            batch.getCourse() != null ? batch.getCourse().getName() : null,
            batch.getExamLocation() != null ? batch.getExamLocation().getExamLocationId() : null,
            batch.getExamLocation() != null ? batch.getExamLocation().getName() : null,
            batch.getMaxLearners(),
            batch.getCurrentLearners(),
            batch.getStartDate(),
            batch.getEndDate(),
            batch.getNote(),
            batch.getStatus() != null ? batch.getStatus().name() : null,
            batch.getRejectionNote(),
            hasPendingUpdate,
            batch.getCreatedBy(),
            createdByName,
            batch.getUpdatedBy(),
            updatedByName,
            batch.getCreatedAt(),
            batch.getUpdatedAt(),
            batch.getVersion()
        );
    }
}
