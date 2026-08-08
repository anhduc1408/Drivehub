package vn.sep490.backend.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.BookingRequest;
import vn.sep490.backend.dto.request.ReportLateRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.BookingResponse;
import vn.sep490.backend.service.BookingService;

@RestController
@RequestMapping("/api/v1/bookings")
@RequiredArgsConstructor
public class BookingController {

        private final BookingService bookingService;

        @PostMapping
        public ApiResponse<BookingResponse> createBooking(
                        @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
                        @RequestBody @Valid BookingRequest request) {

                Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
                String username = authentication.getName();

                BookingResponse result = bookingService.bookPracticalLesson(request, username, idempotencyKey);

                return ApiResponse.<BookingResponse>builder()
                                .result(result)
                                .message("Đăng ký thành công")
                                .build();
        }

        @GetMapping("/slots")
        public ApiResponse<java.util.List<vn.sep490.backend.dto.response.SlotResponse>> getSlots(
                        @RequestParam java.time.LocalDate startDate,
                        @RequestParam java.time.LocalDate endDate,
                        @RequestParam Integer instructorId) {

                Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
                String username = authentication.getName();

                java.util.List<vn.sep490.backend.dto.response.SlotResponse> result = bookingService.getSlots(startDate,
                                endDate, instructorId, username);

                return ApiResponse.<java.util.List<vn.sep490.backend.dto.response.SlotResponse>>builder()
                                .result(result)
                                .message("Lấy danh sách ca tập thành công")
                                .build();
        }

        @PostMapping("/{bookingId}/cancel")
        public ApiResponse<vn.sep490.backend.dto.response.CancelBookingResponse> cancelBooking(
                        @PathVariable Long bookingId,
                        @RequestBody(required = false) @Valid vn.sep490.backend.dto.request.CancelBookingRequest request) {

                Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
                String username = authentication.getName();

                vn.sep490.backend.dto.response.CancelBookingResponse result = bookingService.cancelBooking(bookingId,
                                request, username);

                return ApiResponse.<vn.sep490.backend.dto.response.CancelBookingResponse>builder()
                                .result(result)
                                .message(result.message())
                                .build();
        }

        @GetMapping("/context")
        public ApiResponse<vn.sep490.backend.dto.response.LearnerBookingContextResponse> getLearnerBookingContext() {
                Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
                String username = authentication.getName();

                vn.sep490.backend.dto.response.LearnerBookingContextResponse result = bookingService
                                .getLearnerBookingContext(username);

                return ApiResponse.<vn.sep490.backend.dto.response.LearnerBookingContextResponse>builder()
                                .result(result)
                                .message("Lấy thông tin khóa học thành công")
                                .build();
        }

        @GetMapping("/instructor/slots")
        public ApiResponse<java.util.List<vn.sep490.backend.dto.response.InstructorSlotResponse>> getInstructorSlots(
                        @RequestParam java.time.LocalDate startDate,
                        @RequestParam java.time.LocalDate endDate) {

                Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
                String username = authentication.getName();

                java.util.List<vn.sep490.backend.dto.response.InstructorSlotResponse> result = bookingService
                                .getInstructorSlots(startDate, endDate, username);

                return ApiResponse.<java.util.List<vn.sep490.backend.dto.response.InstructorSlotResponse>>builder()
                                .result(result)
                                .message("Lấy danh sách lịch cá nhân thành công")
                                .build();
        }

        @PostMapping("/instructor/toggle-busy")
        public ApiResponse<Void> toggleInstructorBusy(
                        @RequestBody @Valid vn.sep490.backend.dto.request.ToggleBusyRequest request) {

                Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
                String username = authentication.getName();

                bookingService.toggleInstructorBusyWithReason(
                        request.date(), request.timeSlot(), username,
                        request.reason(), request.evidenceUrl());

                return ApiResponse.<Void>builder()
                                .message("Cập nhật trạng thái ca học thành công")
                                .build();
        }

        @PostMapping("/instructor/batch-busy")
        public ApiResponse<Void> toggleInstructorBusyBatch(
                        @RequestBody @Valid vn.sep490.backend.dto.request.ToggleBusyBatchRequest request) {

                Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
                String username = authentication.getName();

                bookingService.toggleInstructorBusyBatch(request, username);

                return ApiResponse.<Void>builder()
                                .message("Cập nhật trạng thái lịch bận thành công")
                                .build();
        }

        @PostMapping("/{bookingId}/attendance")
        public ApiResponse<Void> confirmAttendance(
                        @PathVariable Long bookingId,
                        @RequestParam(required = false) String status) {

                Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
                String username = authentication.getName();

                bookingService.confirmAttendance(bookingId, status, username);

                return ApiResponse.<Void>builder()
                                .message("Điểm danh thành công")
                                .build();
        }

        @PostMapping("/{bookingId}/report-late")
        public ApiResponse<Void> reportLate(
                        @PathVariable Long bookingId,
                        @RequestBody @Valid ReportLateRequest request) {

                Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
                String username = authentication.getName();

                bookingService.reportLate(bookingId, request, username);

                return ApiResponse.<Void>builder()
                                .message("Báo muộn thành công")
                                .build();
        }

        // UC: Submit Emergency Leave — Giảng viên xem lịch sử đơn nghỉ khẩn cấp của mình
        @GetMapping("/instructor/emergency-leave-history")
        public ApiResponse<java.util.List<vn.sep490.backend.dto.response.EmergencyLeaveRecordResponse>> getMyEmergencyLeaveHistory() {
                Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
                String username = authentication.getName();
                return ApiResponse.<java.util.List<vn.sep490.backend.dto.response.EmergencyLeaveRecordResponse>>builder()
                                .result(bookingService.getMyEmergencyLeaveHistory(username))
                                .build();
        }
}
