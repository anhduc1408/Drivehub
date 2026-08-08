package vn.sep490.backend.dto.response;

import lombok.*;
import vn.sep490.backend.enums.LeadStatus;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeadResponse {
    private Long leadId;
    private String name;
    private String phone;
    private String email;
    private String note;
    private Long courseId;
    private String courseName;
    private String timeToCall;
    private LeadStatus status;
    private Integer assignToId;
    private String assignToName;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private List<LeadHistoryEntry> histories;
}
