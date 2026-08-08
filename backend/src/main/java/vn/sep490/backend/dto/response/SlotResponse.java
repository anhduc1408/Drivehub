package vn.sep490.backend.dto.response;

import java.time.LocalDate;

public record SlotResponse(
    LocalDate date,
    int timeSlot,
    String status,
    Long bookingId,
    Integer lateMinutes,
    String lateReason,
    String morningShift,
    String afternoonShift
) {}
