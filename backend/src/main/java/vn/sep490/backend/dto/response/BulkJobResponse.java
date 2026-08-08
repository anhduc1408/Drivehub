package vn.sep490.backend.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BulkJobResponse {
    private String jobId;
    private String status;
    private Integer totalRows;
    private Integer processedRows;
    private List<LearnerProgressResultResponse> errors;
}
