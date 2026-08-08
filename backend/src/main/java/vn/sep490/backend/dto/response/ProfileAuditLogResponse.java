package vn.sep490.backend.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProfileAuditLogResponse {
    private Long id;
    private String actionType;
    private LocalDateTime timestamp;
    private String ipAddress;
    private Integer actorId;
    private String actorName;
}
