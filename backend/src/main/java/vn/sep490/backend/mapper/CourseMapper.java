package vn.sep490.backend.mapper;

import org.springframework.stereotype.Component;
import vn.sep490.backend.dto.request.CourseFeeBatchRequest;
import vn.sep490.backend.dto.request.CourseRequest;
import vn.sep490.backend.dto.response.CourseFeeBatchResponse;
import vn.sep490.backend.dto.response.CourseResponse;
import vn.sep490.backend.entity.Course;
import vn.sep490.backend.entity.CourseFeeBatch;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.enums.CourseStatus;
import vn.sep490.backend.repository.UserRepository;

import java.util.List;
import java.util.stream.Collectors;

@Component
public class CourseMapper {

    private final UserRepository userRepository;

    public CourseMapper(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public Course toEntity(CourseRequest request) {
        if (request == null) return null;
        
        Course course = Course.builder()
                .category(request.category())
                .name(request.name())
                .description(request.description())
                .content(request.content())
                .duration(request.duration())
                .totalCost(request.totalCost())
                .image(request.image())
                .note(request.note())
                .status(request.status() != null ? CourseStatus.valueOf(request.status()) : null)
                .build();
                
        return course;
    }

    public CourseFeeBatch toEntity(CourseFeeBatchRequest request, Course course) {
        if (request == null) return null;
        return CourseFeeBatch.builder()
                .name(request.name())
                .cost(request.cost())
                .duration(request.duration())
                .course(course)
                .build();
    }

    public CourseResponse toResponse(Course entity, List<CourseFeeBatch> batches) {
        if (entity == null) return null;
        
        List<CourseFeeBatchResponse> batchResponses = null;
        if (batches != null) {
            batchResponses = batches.stream()
                    .map(this::toResponse)
                    .collect(Collectors.toList());
        }

        String createdByName = null;
        if (entity.getCreatedBy() != null) {
            createdByName = userRepository.findByEmail(entity.getCreatedBy()).map(User::getFullName).orElse(null);
        }
        
        String updatedByName = null;
        if (entity.getUpdatedBy() != null) {
            updatedByName = userRepository.findByEmail(entity.getUpdatedBy()).map(User::getFullName).orElse(null);
        }

        Long shadowDraftId = null;
        String shadowDraftStatus = null;
        if (entity.getShadowDrafts() != null && !entity.getShadowDrafts().isEmpty()) {
            // Find the most recent active shadow draft
            Course draft = entity.getShadowDrafts().stream()
                .filter(d -> d.getEditStatus() == vn.sep490.backend.enums.CourseEditStatus.EDITING_DRAFT 
                          || d.getEditStatus() == vn.sep490.backend.enums.CourseEditStatus.PENDING_UPDATE)
                .findFirst().orElse(null);
            if (draft != null) {
                shadowDraftId = draft.getCourseId();
                shadowDraftStatus = draft.getStatus() != null ? draft.getStatus().name() : null;
            }
        }

        return new CourseResponse(
                entity.getCourseId(),
                entity.getCategory(),
                entity.getName(),
                entity.getDescription(),
                entity.getContent(),
                entity.getDuration(),
                entity.getTotalCost(),
                entity.getImage(),
                entity.getNote(),
                entity.getStatus() != null ? entity.getStatus().name() : null,
                entity.getEditStatus() != null ? entity.getEditStatus().name() : null,
                entity.getRejectionNote(),
                entity.getDeactivationReason(),
                entity.getLiveCourse() != null ? entity.getLiveCourse().getCourseId() : null,
                entity.getCreatedBy(),
                createdByName,
                entity.getUpdatedBy(),
                updatedByName,
                entity.getCreatedAt(),
                entity.getUpdatedAt(),
                entity.getVersion() == null ? 0 : entity.getVersion(),
                batchResponses,
                shadowDraftId,
                shadowDraftStatus
        );
    }
    
    public CourseFeeBatchResponse toResponse(CourseFeeBatch entity) {
        if (entity == null) return null;
        return new CourseFeeBatchResponse(
                entity.getCourseFeeBatchId(),
                entity.getName(),
                entity.getCost(),
                entity.getDuration()
        );
    }
}
