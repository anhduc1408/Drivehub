package vn.sep490.backend.dto.response;

import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class SystemHolidayResponse {
    private Long id;

    private String title;

    private LocalDate startDate;

    private LocalDate endDate;

    private String description;

    private String location;

    private LocalDateTime createdAt;

    private String createdBy;
}
