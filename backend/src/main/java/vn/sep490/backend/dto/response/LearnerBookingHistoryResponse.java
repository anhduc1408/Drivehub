package vn.sep490.backend.dto.response;

import java.time.LocalDate;
import vn.sep490.backend.enums.AttendanceStatus;
import vn.sep490.backend.enums.BookingStatus;

public record LearnerBookingHistoryResponse(
    Long bookingId,
    LocalDate bookingDate,
    int timeSlot,
    BookingStatus status,
    AttendanceStatus attendance,
    String instructorName,
    boolean hasFeedback,
    Long feedbackId
) {}
