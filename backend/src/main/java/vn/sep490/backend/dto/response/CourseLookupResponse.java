package vn.sep490.backend.dto.response;

import lombok.*;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class CourseLookupResponse {
    private Long courseId;
    private String name;
}
