package vn.sep490.backend.dto.response;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class UserNotificationResponse {
    private Long id;
    private Long campaignId;
    private String title;
    private String content;
    private String channel;
    private Boolean isRead;
    private LocalDateTime createdAt;
}
