package vn.sep490.backend.dto.response;

import lombok.Builder;
import vn.sep490.backend.enums.ProfileStatus;

import java.time.LocalDateTime;

@Builder
public record ManagerProfileResponse(
    int learnerProfileId,
    String learnerName,
    String learnerEmail,
    String cccdNumber,
    String courseName,
    String classType,
    LocalDateTime submittedAt,
    ProfileStatus profileStatus,
    Integer saleId,
    String saleName,
    long idleHours,
    Integer version
) {}
