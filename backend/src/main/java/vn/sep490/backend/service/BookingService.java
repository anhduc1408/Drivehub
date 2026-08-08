package vn.sep490.backend.service;

import vn.sep490.backend.dto.request.BookingRequest;
import vn.sep490.backend.dto.request.ReportLateRequest;
import vn.sep490.backend.dto.response.BookingResponse;

import java.time.LocalDate;
import java.util.List;

public interface BookingService {
    BookingResponse bookPracticalLesson(BookingRequest request, String username, String idempotencyKey);
    
    List<vn.sep490.backend.dto.response.SlotResponse> getSlots(LocalDate startDate, LocalDate endDate, Integer instructorId, String username);

    vn.sep490.backend.dto.response.CancelBookingResponse cancelBooking(Long bookingId, vn.sep490.backend.dto.request.CancelBookingRequest request, String username);
    
    vn.sep490.backend.dto.response.LearnerBookingContextResponse getLearnerBookingContext(String username);

    List<vn.sep490.backend.dto.response.InstructorSlotResponse> getInstructorSlots(LocalDate startDate, LocalDate endDate, String username);

    void toggleInstructorBusy(LocalDate date, int timeSlot, String username);

    void toggleInstructorBusyWithReason(LocalDate date, int timeSlot, String username, String reason, String evidenceUrl);

    void toggleInstructorBusyBatch(vn.sep490.backend.dto.request.ToggleBusyBatchRequest request, String username);

    void confirmAttendance(Long bookingId, String attendanceStatus, String username);

    void reportLate(Long bookingId, ReportLateRequest request, String username);

    // UC: Submit Emergency Leave — Lịch sử đơn nghỉ khẩn cấp
    java.util.List<vn.sep490.backend.dto.response.EmergencyLeaveRecordResponse> getMyEmergencyLeaveHistory(String username);
}
