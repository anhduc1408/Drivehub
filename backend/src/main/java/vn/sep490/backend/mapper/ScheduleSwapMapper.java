// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\mapper\ScheduleSwapMapper.java
package vn.sep490.backend.mapper;

import org.springframework.stereotype.Component;
import vn.sep490.backend.dto.response.ScheduleSwapResponseDto;
import vn.sep490.backend.entity.ScheduleSwapRequest;

@Component
public class ScheduleSwapMapper {

    public ScheduleSwapResponseDto toResponseDto(ScheduleSwapRequest request) {
        if (request == null) return null;

        return new ScheduleSwapResponseDto(
                request.getSwapRequestId(),
                request.getSender().getUserId(),
                request.getSender().getFullName() != null ? request.getSender().getFullName() : request.getSender().getEmail(),
                request.getReceiver().getUserId(),
                request.getReceiver().getFullName() != null ? request.getReceiver().getFullName() : request.getReceiver().getEmail(),
                request.getSwapType().name(),
                request.getTargetDate(),
                request.getTimeSlot(),
                request.getNote(),
                request.getStatus().name(),
                request.getCreatedAt()
        );
    }
}
