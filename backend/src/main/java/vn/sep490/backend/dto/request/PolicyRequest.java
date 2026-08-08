package vn.sep490.backend.dto.request;

import jakarta.persistence.Column;
import lombok.*;

import java.time.LocalDate;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class PolicyRequest {
    private String title;

    private String content;

    private LocalDate effectiveDate;
}
