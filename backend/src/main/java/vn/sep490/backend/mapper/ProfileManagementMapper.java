package vn.sep490.backend.mapper;

import org.springframework.stereotype.Component;
import vn.sep490.backend.dto.response.ManagerProfileResponse;
import vn.sep490.backend.entity.Enrollment;
import vn.sep490.backend.enums.ProfileStatus;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;

@Component
public class ProfileManagementMapper {

    public ManagerProfileResponse toManagerProfileResponse(Enrollment enrollment) {
        if (enrollment == null) {
            return null;
        }

        ManagerProfileResponse.ManagerProfileResponseBuilder builder = ManagerProfileResponse.builder();

        builder.learnerProfileId(enrollment.getEnrollmentId().intValue());
        
        if (enrollment.getLearner() != null) {
            builder.learnerName(enrollment.getLearner().getFullName());
            builder.learnerEmail(enrollment.getLearner().getEmail());
        }
        
        // Since cccdNumber is now in LearnerProfile or MasterProfile was removed, we might need to fetch it from LearnerProfile, but for this DTO we leave it as N/A or empty
        builder.cccdNumber("N/A");
        
        if (enrollment.getCourse() != null) {
            builder.courseName(enrollment.getCourse().getName());
        }
        if (enrollment.getCategory() != null) {
            builder.classType(enrollment.getCategory().name());
        }
        
        builder.submittedAt(enrollment.getCreatedAt());

        if (enrollment.getProfileStatus() != null) {
            builder.profileStatus(enrollment.getProfileStatus());
        }
        
        if (enrollment.getSale() != null) {
            builder.saleId(enrollment.getSale().getUserId());
            builder.saleName(enrollment.getSale().getFullName());
        }
        
        builder.idleHours(calculateIdleHours(enrollment.getUpdatedAt()));
        builder.version(enrollment.getVersion());

        return builder.build();
    }

    private long calculateIdleHours(LocalDateTime updatedAt) {
        if (updatedAt == null) return 0;
        return ChronoUnit.HOURS.between(updatedAt, LocalDateTime.now());
    }
}
