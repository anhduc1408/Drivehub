package vn.sep490.backend.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class EmergencyLeaveRecordResponse {
    private Long id;
    private LocalDate leaveDate;
    private int timeSlot;
    private String timeSlotLabel;
    private String reason;
    private String evidenceUrl;
    private int affectedLearnerCount;
    private String affectedLearnerName;
    private LocalDateTime createdAt;
}
