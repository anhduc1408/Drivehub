package vn.sep490.backend.dto.response;

import jakarta.persistence.Column;
import lombok.*;

import java.time.LocalDate;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class PolicyResponse {

    private Long id;

    private String title;

    private String content;

    private LocalDate effectiveDate;
}
