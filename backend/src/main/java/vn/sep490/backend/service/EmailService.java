package vn.sep490.backend.service;

public interface EmailService {
        void sendOtpEmail(String toEmail, String otpCode);

        void sendResetPasswordEmail(String toEmail, String resetLink);

        void sendPaymentRejectionEmail(String toEmail, String learnerName, String feePlanName, String reason);

        void sendCancelRequestResultEmail(String toEmail, String status, String reason);

        void sendAttendanceAbsentEmail(String toEmail, String receiverName, String learnerName, String instructorName,
                        java.time.LocalDate bookingDate, int timeSlot);

        void sendScheduleSwapNotificationEmail(String toEmail, String receiverName, String learnerName,
                        String oldInstructorName, String newInstructorName, java.time.LocalDate bookingDate,
                        int timeSlot);

        void sendCourseApprovalRequestEmail(String ownerEmail, String managerName, String courseName);

        void sendCourseApprovalCancelEmail(String ownerEmail, String managerName, String courseName);

        void sendCourseDeactivationRequestEmail(String ownerEmail, String managerName, String courseName,
                        String reason);

        void sendCourseDeactivationCancelEmail(String ownerEmail, String managerName, String courseName);

        void sendDatRejectionEmail(String toEmail, String instructorName, String learnerName, String reason);

        void sendLatePaymentApprovalEmail(String toEmail, String learnerName, String feePlanName,
                        java.time.LocalDate expectedPayDate);

        void sendLatePaymentRejectionEmail(String toEmail, String learnerName, String feePlanName, String reason);

        void sendScheduleSwapRequestEmail(String toEmail, String receiverName, String senderName,
                        String swapTypeLabel, java.time.LocalDate targetDate, Integer timeSlot, String note);

        void sendScheduleSwapApprovalEmail(String toEmail, String senderName, String receiverName,
                        String swapTypeLabel, java.time.LocalDate targetDate, Integer timeSlot);

        void sendScheduleSwapRejectionEmail(String toEmail, String senderName, String receiverName,
                        String swapTypeLabel, java.time.LocalDate targetDate, Integer timeSlot, String reason);

        void sendAccountCreationEmail(String toEmail, String fullName, String rawPassword);

        // Gửi email nhắc nhở giảng viên nộp lịch bận trước 18:30 thứ Bảy (UC: Auto Send Saturday Busy Schedule Reminder)
        void sendBusyScheduleReminderEmail(String toEmail, String instructorName, String portalUrl, String deadline);

        // Gửi email thông báo hủy ca học khẩn cấp cho học viên bị ảnh hưởng
        void sendEmergencyLeaveStudentEmail(String toEmail, String studentName, String instructorName,
                        String leaveDate, String timeSlotLabel, String reason, String evidenceUrl);

        // Gửi email thông báo nghỉ khẩn cấp cho quản lý (informational only)
        void sendEmergencyLeaveManagerEmail(String toEmail, String managerName, String instructorName,
                        String leaveDate, String leaveTypeLabel, String timeSlotLabel,
                        int affectedCount, String reason, String evidenceUrl);

        // UC 3.3.1.70: Gửi email nhắc giảng viên điểm danh (1 lần duy nhất sau 30p ca học kết thúc)
        void sendAttendanceReminderEmail(String toEmail, String instructorName,
                        String learnerName, java.time.LocalDate bookingDate, int timeSlot, String portalUrl);

        // UC 3.3.1.70: Gửi email yêu cầu học viên đánh giá buổi học (1 lần duy nhất)
        void sendFeedbackRequestEmail(String toEmail, String learnerName,
                        String instructorName, java.time.LocalDate bookingDate, int timeSlot, String portalUrl);

        void sendComplaintResultEmail(String toEmail, String submitterName, String title, String status, String notes);
}