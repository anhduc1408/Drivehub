package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FaqRequest {
    private String name;

    @NotBlank(message = "Câu hỏi không được để trống")
    private String question;

    private String answer;

    private String category;
}

