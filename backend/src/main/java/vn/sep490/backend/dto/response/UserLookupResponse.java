package vn.sep490.backend.dto.response;

import lombok.*;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class UserLookupResponse {
    private int userId;
    private String email;
    private String fullName;
}
