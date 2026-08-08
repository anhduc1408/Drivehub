package vn.sep490.backend.mapper;

import org.springframework.stereotype.Component;
import vn.sep490.backend.dto.response.ComplaintResponseDto;
import vn.sep490.backend.entity.ComplaintRequest;
import vn.sep490.backend.entity.User;

@Component
public class ComplaintMapper {

    public ComplaintResponseDto toComplaintResponseDto(ComplaintRequest request) {
        if (request == null) {
            return null;
        }

        User user = request.getUser();
        String submitterName = user != null ? user.getFullName() : null;

        // Determine submitter role from their roles
        String submitterRole = "Người dùng";
        if (user != null && user.getRoles() != null && !user.getRoles().isEmpty()) {
            // Pick the most relevant role for display
            boolean isLearner = user.getRoles().stream()
                    .anyMatch(r -> r.getName().equalsIgnoreCase("LEARNER"));
            boolean isInstructor = user.getRoles().stream()
                    .anyMatch(r -> r.getName().equalsIgnoreCase("INSTRUCTOR"));
            if (isLearner) {
                submitterRole = "Học viên";
            } else if (isInstructor) {
                submitterRole = "Giáo viên";
            }
        }

        return new ComplaintResponseDto(
            request.getComplaintRequestId(),
            submitterName,
            submitterRole,
            request.getTitle(),
            request.getContent(),
            request.getEvidenceImage(),
            request.getStatus() != null ? request.getStatus().name() : null,
            request.getNotes(),
            request.getVersion(),
            request.getCreatedAt(),
            request.getUpdatedAt()
        );
    }
}
