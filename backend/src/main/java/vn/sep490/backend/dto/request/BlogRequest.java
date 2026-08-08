package vn.sep490.backend.dto.request;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BlogRequest {
    private String title;
    private String content;
    private String category;
    private String thumbnail;
    private String status; // DRAFT, PENDING, VISIBLE
    private Boolean publishNow; // for Owner/Manager to bypass review
}
