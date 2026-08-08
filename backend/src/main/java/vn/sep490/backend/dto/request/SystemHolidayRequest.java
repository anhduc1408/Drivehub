package vn.sep490.backend.dto.request;

import lombok.*;

import java.time.LocalDate;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class SystemHolidayRequest {
    private String title;

    private LocalDate startDate;

    private LocalDate endDate;

    private String description;

    private String location;
}
