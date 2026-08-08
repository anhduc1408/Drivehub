package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.*;
import vn.sep490.backend.enums.LeadStatus;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeadUpdateRequest {
    @NotNull(message = "INVALID_KEY")
    private LeadStatus status;

    private String note;
}
