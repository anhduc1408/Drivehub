package vn.sep490.backend.dto.response;

import lombok.*;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class BatchLookupResponse {
    private Long batchId;
    private String name;
    private String courseName;
}
