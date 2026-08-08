package vn.sep490.backend.dto.response;

import lombok.*;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class RoleLookupResponse {
    private String name;
    private String description;
}
