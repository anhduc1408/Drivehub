package vn.sep490.backend.dto.response;

import lombok.*;
import vn.sep490.backend.enums.NotificationChannel;
import vn.sep490.backend.enums.TargetType;

import java.time.LocalDateTime;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class NotificationCampaignResponse {
    private Long id;
    private String title;
    private String content;
    private NotificationChannel channel;
    private TargetType targetType;
    private String targetValue;
    private int recipientCount;
    private LocalDateTime createdAt;
    private String createdBy;
}
