package vn.sep490.backend.dto.response;

import java.time.LocalDate;

public record InstructorSlotResponse(
    LocalDate date,
    int timeSlot,
    String status,
    Long bookingId,
    Integer learnerId,
    String learnerName,
    String learnerPhone,
    String bookingStatus,
    String attendanceStatus,
    Integer lateMinutes,
    String lateReason,
    String morningShift,
    String afternoonShift
) {}
