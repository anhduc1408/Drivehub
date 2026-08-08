package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RuleRequest {
    @NotBlank(message = "Code không được để trống")
    private String code;

    @NotBlank(message = "Title không được để trống")
    private String title;

    private String category;

    private String description;
}
