package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeadCreateRequest {
    @NotBlank(message = "LEAD_NAME_REQUIRED")
    private String name;

    @NotBlank(message = "LEAD_PHONE_REQUIRED")
    private String phone;

    private String email;

    @NotNull(message = "LEAD_COURSE_REQUIRED")
    private Long courseId;

    private String timeToCall; // pick date/time to call
    private String note;       // customer notes
}
