package vn.sep490.backend.dto.response;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RuleResponse {
    private Long systemRuleId;
    private String code;
    private String title;
    private String category;
    private String description;
}
