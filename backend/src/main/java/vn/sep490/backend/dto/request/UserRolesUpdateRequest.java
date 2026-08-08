package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotEmpty;
import lombok.*;

import java.util.Set;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class UserRolesUpdateRequest {
    @NotEmpty(message = "ROLE_REQUIRED")
    private Set<String> roles;
}
