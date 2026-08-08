package vn.sep490.backend.dto.response;

import lombok.*;
import vn.sep490.backend.enums.FaqStatus;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FaqResponse {
    private Long faqId;
    private String name;
    private String question;
    private String answer;
    private String category;
    private int viewCount;
    private FaqStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

