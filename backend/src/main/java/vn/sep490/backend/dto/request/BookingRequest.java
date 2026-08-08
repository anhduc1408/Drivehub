package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record BookingRequest(
    @NotNull(message = "INSTRUCTOR_ID_REQUIRED")
    Integer instructorId,

    @NotNull(message = "BOOKING_DATE_REQUIRED")
    @jakarta.validation.constraints.FutureOrPresent(message = "BOOKING_DATE_MUST_BE_FUTURE")
    LocalDate bookingDate,

    @Min(value = 1, message = "INVALID_TIME_SLOT")
    @Max(value = 11, message = "INVALID_TIME_SLOT")
    int timeSlot
) {}
