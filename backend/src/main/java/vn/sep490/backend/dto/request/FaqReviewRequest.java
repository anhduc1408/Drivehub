package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.*;
import vn.sep490.backend.enums.FaqStatus;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FaqReviewRequest {
    @NotNull(message = "Trạng thái không được để trống")
    private FaqStatus status; // Expected to be PENDING_ANSWER or REJECTED
}

