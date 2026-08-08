package vn.sep490.backend.dto.response;

import java.time.LocalDate;
import vn.sep490.backend.enums.BookingStatus;

public record BookingResponse(
    Long bookingId,
    Integer learnerId,
    Integer instructorId,
    String instructorName,
    LocalDate bookingDate,
    int timeSlot,
    BookingStatus status
) {}
