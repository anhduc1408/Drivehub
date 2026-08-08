// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\dto\response\LearningLocationResponse.java
package vn.sep490.backend.dto.response;

import java.time.LocalDateTime;

public record LearningLocationResponse(
    Long learningLocationId,
    String areaName,
    String yardName,
    String address,
    String googleMapUrl,
    String morningShift,
    String afternoonShift,
    LocalDateTime createdAt,
    LocalDateTime updatedAt,
    String createdBy,
    String updatedBy,
    Boolean isActive
) {}
