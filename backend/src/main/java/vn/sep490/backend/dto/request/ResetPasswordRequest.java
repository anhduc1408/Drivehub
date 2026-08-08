package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ResetPasswordRequest {
    @NotBlank(message = "TOKEN_IS_REQUIRED")
    String token;

    @NotBlank(message = "PASSWORD_IS_REQUIRED")
    String newPassword;

    @NotBlank(message = "PASSWORD_IS_REQUIRED")
    String confirmPassword;
}
