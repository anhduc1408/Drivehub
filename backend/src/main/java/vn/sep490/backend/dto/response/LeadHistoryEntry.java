package vn.sep490.backend.dto.response;

import lombok.*;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeadHistoryEntry {
    private String status;
    private String note;
    private String createdBy;
    private String creatorName;
    private String createdAt; // ISO-8601 string (LocalDateTime.toString())
}
