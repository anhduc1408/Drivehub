package vn.sep490.backend.job;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import vn.sep490.backend.entity.Booking;
import vn.sep490.backend.enums.AttendanceStatus;
import vn.sep490.backend.repository.BookingRepository;
import vn.sep490.backend.service.EmailService;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/**
 * UC 3.3.1.70: Auto Send Attendance Reminder Emails
 * <p>
 * Cron Job chạy chính xác 30 phút sau khi mỗi ca học kết thúc.
 * Mỗi lần kích hoạt, job chỉ query đúng 1 ngày + 1 timeSlot → cực kỳ nhẹ, không
 * lag.
 * <p>
 * Lịch kích hoạt (Asia/Ho_Chi_Minh):
 * - 08:30 → Xử lý TimeSlot 1 (7–8h)
 * - 09:30 → Xử lý TimeSlot 2 (8–9h)
 * - 10:30 → Xử lý TimeSlot 3 (9–10h)
 * - 11:30 → Xử lý TimeSlot 4 (10–11h)
 * - 12:30 → Xử lý TimeSlot 5 (11–12h)
 * - 13:30 → Xử lý TimeSlot 6 (12–13h)
 * - 14:30 → Xử lý TimeSlot 7 (13–14h)
 * - 15:30 → Xử lý TimeSlot 8 (14–15h)
 * - 16:30 → Xử lý TimeSlot 9 (15–16h)
 * - 17:30 → Xử lý TimeSlot 10 (16–17h)
 * - 18:30 → Xử lý TimeSlot 11 (17–18h)
 * - 19:30 → Xử lý TimeSlot 12 (18–19h)
 * Cơ chế "chỉ gửi 1 lần":
 * - attendanceReminderSent = true → không gửi lại email nhắc điểm danh cho
 * giảng viên
 * - feedbackEmailSent = true → không gửi lại email feedback cho học viên
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class AttendanceReminderJob {

        private final BookingRepository bookingRepository;
        private final EmailService emailService;

        @Value("${app.portal-url:http://localhost:5173}")
        private String portalUrl;

        // -------------------------------------------------------------------------
        // Cron chính xác: 30 phút sau mỗi ca học kết thúc
        // Cron: giây phút giờ ngày tháng ngày-trong-tuần
        // Chạy lúc HH:30 với HH = 8,9,...,19 (tương ứng 12 ca học kết thúc lúc HH:00)
        // -------------------------------------------------------------------------
        @Scheduled(cron = "0 30 8,9,10,11,12,13,14,15,16,17,18,19 * * ?", zone = "Asia/Ho_Chi_Minh")
        @Transactional
        public void processEndedLessonNotifications() {
                // Xác định timeSlot vừa kết thúc 30 phút trước:
                // Job chạy lúc HH:30 → ca học kết thúc lúc HH:00 → timeSlot = HH - 7
                // Ví dụ: 8:30 → HH=8 → timeSlot = 8 - 7 = 1 (Ca 1: 7-8h ✓)
                int currentHour = LocalTime.now().getHour();
                int targetSlot = currentHour - 7;
                LocalDate today = LocalDate.now();

                log.info("=== [AttendanceReminderJob] Bắt đầu xử lý | Ngày: {} | TimeSlot: {} ({}:00 - {}:00) ===",
                                today, targetSlot, currentHour - 1, currentHour);

                // Query cực kỳ hẹp: chỉ 1 ngày + 1 timeSlot cụ thể
                List<Booking> bookings;
                try {
                        bookings = bookingRepository.findBookingsForReminderByDateAndSlot(today, targetSlot);
                } catch (Exception e) {
                        // E-1: Không kết nối được database
                        log.error("[AttendanceReminderJob] E-1: Lỗi truy vấn DB cho slot {} ngày {}: {}",
                                        targetSlot, today, e.getMessage(), e);
                        return;
                }

                if (bookings == null || bookings.isEmpty()) {
                        // AF-01 / AF-02: Không có booking nào cần xử lý
                        log.info("[AttendanceReminderJob] Không có booking nào cần xử lý cho slot {} ngày {}. Kết thúc.",
                                        targetSlot, today);
                        return;
                }

                log.info("[AttendanceReminderJob] Tìm thấy {} booking cần xử lý.", bookings.size());

                int attendanceEmailSent = 0;
                int feedbackEmailSent = 0;
                int attendanceSkipped = 0;
                int feedbackSkipped = 0;
                int errorCount = 0;

                for (Booking booking : bookings) {
                        // ---------------------------------------------------------------
                        // PHẦN A: Gửi email nhắc điểm danh cho giảng viên
                        // Điều kiện: chưa gửi lần nào + attendance vẫn đang PENDING
                        // ---------------------------------------------------------------
                        if (Boolean.FALSE.equals(booking.getAttendanceReminderSent())
                                        && booking.getAttendance() == AttendanceStatus.PENDING) {

                                String instructorEmail = booking.getInstructor() != null
                                                ? booking.getInstructor().getEmail()
                                                : null;
                                String instructorName = booking.getInstructor() != null
                                                && booking.getInstructor().getFullName() != null
                                                                ? booking.getInstructor().getFullName()
                                                                : "Giảng viên";
                                String learnerName = booking.getLearner() != null
                                                && booking.getLearner().getFullName() != null
                                                                ? booking.getLearner().getFullName()
                                                                : "Học viên";

                                // AF-03: Bỏ qua email không hợp lệ
                                if (!StringUtils.hasText(instructorEmail) || !instructorEmail.contains("@")) {
                                        log.warn("[AttendanceReminderJob] AF-03: Bỏ qua bookingId={} — email giảng viên không hợp lệ: '{}'",
                                                        booking.getBookingId(), instructorEmail);
                                        attendanceSkipped++;
                                } else {
                                        try {
                                                emailService.sendAttendanceReminderEmail(
                                                                instructorEmail, instructorName, learnerName,
                                                                booking.getBookingDate(), booking.getTimeSlot(),
                                                                portalUrl);
                                                // ✅ Cập nhật flag NGAY sau khi gửi thành công → đảm bảo chỉ gửi 1 lần
                                                booking.setAttendanceReminderSent(true);
                                                bookingRepository.save(booking);
                                                log.info("[AttendanceReminderJob] ✅ Đã gửi email nhắc điểm danh: bookingId={}, giảng viên={} <{}>",
                                                                booking.getBookingId(), instructorName,
                                                                instructorEmail);
                                                attendanceEmailSent++;
                                        } catch (Exception e) {
                                                // E-2: Email service lỗi → KHÔNG cập nhật flag để lần sau retry
                                                log.error("[AttendanceReminderJob] E-2: Lỗi gửi email nhắc điểm danh bookingId={}: {}",
                                                                booking.getBookingId(), e.getMessage());
                                                errorCount++;
                                        }
                                }
                        } else if (Boolean.TRUE.equals(booking.getAttendanceReminderSent())) {
                                // AF-02: Đã gửi rồi → bỏ qua
                                attendanceSkipped++;
                        }

                        // ---------------------------------------------------------------
                        // PHẦN B: Gửi email yêu cầu feedback cho học viên
                        // Điều kiện: chưa gửi lần nào + học viên KHÔNG bị đánh dấu Absent (BR-35)
                        // ---------------------------------------------------------------
                        if (Boolean.FALSE.equals(booking.getFeedbackEmailSent())
                                        && booking.getAttendance() != AttendanceStatus.ABSENT) {

                                String learnerEmail = booking.getLearner() != null
                                                ? booking.getLearner().getEmail()
                                                : null;
                                String learnerName = booking.getLearner() != null
                                                && booking.getLearner().getFullName() != null
                                                                ? booking.getLearner().getFullName()
                                                                : "Học viên";
                                String instructorName = booking.getInstructor() != null
                                                && booking.getInstructor().getFullName() != null
                                                                ? booking.getInstructor().getFullName()
                                                                : "Giảng viên";

                                // AF-03: Bỏ qua email không hợp lệ
                                if (!StringUtils.hasText(learnerEmail) || !learnerEmail.contains("@")) {
                                        log.warn("[AttendanceReminderJob] AF-03: Bỏ qua bookingId={} — email học viên không hợp lệ: '{}'",
                                                        booking.getBookingId(), learnerEmail);
                                        feedbackSkipped++;
                                } else {
                                        try {
                                                emailService.sendFeedbackRequestEmail(
                                                                learnerEmail, learnerName, instructorName,
                                                                booking.getBookingDate(), booking.getTimeSlot(),
                                                                portalUrl);
                                                // ✅ Cập nhật flag NGAY sau khi gửi thành công → đảm bảo chỉ gửi 1 lần
                                                booking.setFeedbackEmailSent(true);
                                                bookingRepository.save(booking);
                                                log.info("[AttendanceReminderJob] ✅ Đã gửi email yêu cầu feedback: bookingId={}, học viên={} <{}>",
                                                                booking.getBookingId(), learnerName, learnerEmail);
                                                feedbackEmailSent++;
                                        } catch (Exception e) {
                                                // E-2: Email service lỗi → KHÔNG cập nhật flag để lần sau retry
                                                log.error("[AttendanceReminderJob] E-2: Lỗi gửi email feedback bookingId={}: {}",
                                                                booking.getBookingId(), e.getMessage());
                                                errorCount++;
                                        }
                                }
                        } else if (booking.getAttendance() == AttendanceStatus.ABSENT) {
                                // AF-01: Học viên vắng mặt → không gửi email feedback
                                feedbackSkipped++;
                        }
                }

                // Ghi log tổng kết
                log.info("=== [AttendanceReminderJob] Hoàn thành | Slot: {} | Tổng booking: {} | " +
                                "Email nhắc điểm danh: {} gửi, {} bỏ qua | " +
                                "Email feedback: {} gửi, {} bỏ qua | Lỗi: {} ===",
                                targetSlot, bookings.size(),
                                attendanceEmailSent, attendanceSkipped,
                                feedbackEmailSent, feedbackSkipped,
                                errorCount);
        }
}
