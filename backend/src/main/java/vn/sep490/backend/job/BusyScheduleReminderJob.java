package vn.sep490.backend.job;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.service.EmailService;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

/**
 * UC: Auto Send Saturday Busy Schedule Reminder
 * <p>
 * Cron Job chạy mỗi thứ Sáu lúc 18:30 (giờ Việt Nam) để tự động gửi email
 * nhắc nhở tất cả giảng viên nộp lịch bận trước 18:30 thứ Bảy.
 * <p>
 * Business Rules:
 * - BR-19: Lịch bận phải được cập nhật trước 18:30 thứ Bảy hàng tuần
 * - BR-44: Email nhắc nhở phải chứa đường dẫn cổng thông tin
 * - BR-45: Quá trình gửi email nhắc nhở phải chạy tự động mỗi thứ Sáu lúc 18:30
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class BusyScheduleReminderJob {

    private final UserRepository userRepository;
    private final EmailService emailService;

    /**
     * Lưu ngày thứ Sáu gần nhất đã gửi email để tránh gửi trùng (AF-03).
     * Biến volatile đảm bảo thread-safety cho môi trường multi-thread.
     */
    private static volatile LocalDate lastSentFriday = null;

    /**
     * URL cổng thông tin giảng viên, đọc từ application.yml
     * Mặc định: http://localhost:5173
     */
    @Value("${app.portal-url:http://localhost:5173}")
    private String portalUrl;

    /**
     * Cron Job chính - chạy mỗi thứ Sáu lúc 18:30 giờ Việt Nam
     * Cron expression: giây phút giờ ngày tháng ngày-trong-tuần
     */
    @Scheduled(cron = "0 30 18 ? * FRI", zone = "Asia/Ho_Chi_Minh")
    public void sendBusyScheduleReminder() {
        LocalDate today = LocalDate.now();
        log.info("=== [BusyScheduleReminderJob] Bắt đầu tiến trình nhắc lịch bận | Ngày: {} ===", today);

        // ---------------------------------------------------------------
        // AF-03: Kiểm tra xem tuần này đã gửi email nhắc nhở chưa
        // ---------------------------------------------------------------
        if (lastSentFriday != null && lastSentFriday.isEqual(today)) {
            log.warn("[BusyScheduleReminderJob] AF-03: Email nhắc lịch bận đã được gửi cho tuần này ({}). Bỏ qua.", today);
            return;
        }

        // ---------------------------------------------------------------
        // Lấy danh sách tất cả giảng viên đang hoạt động
        // ---------------------------------------------------------------
        List<User> instructors;
        try {
            instructors = userRepository.findUsersByRoleName("INSTRUCTOR");
        } catch (Exception e) {
            // E-1: Không kết nối được database
            log.error("[BusyScheduleReminderJob] E-1: Không thể lấy danh sách giảng viên từ database: {}", e.getMessage(), e);
            return;
        }

        // ---------------------------------------------------------------
        // AF-01: Không tìm thấy giảng viên nào
        // ---------------------------------------------------------------
        if (instructors == null || instructors.isEmpty()) {
            log.warn("[BusyScheduleReminderJob] AF-01: Không tìm thấy giảng viên nào trong hệ thống. Kết thúc tiến trình.");
            return;
        }

        log.info("[BusyScheduleReminderJob] Tìm thấy {} giảng viên. Bắt đầu gửi email nhắc nhở...", instructors.size());

        // Tính ngày hạn chót: Thứ Bảy tuần này lúc 18:30
        LocalDate saturday = today.plusDays(1); // Thứ Sáu + 1 = Thứ Bảy
        String deadline = saturday.format(DateTimeFormatter.ofPattern("dd/MM/yyyy", new Locale("vi", "VN")))
                + " lúc 18:30";

        // Đếm kết quả gửi
        int successCount = 0;
        int skipCount = 0;
        int failCount = 0;

        for (User instructor : instructors) {
            String email = instructor.getEmail();
            String fullName = instructor.getFullName() != null ? instructor.getFullName() : "Giảng viên";

            // ---------------------------------------------------------------
            // AF-02: Bỏ qua email không hợp lệ
            // ---------------------------------------------------------------
            if (!StringUtils.hasText(email) || !email.contains("@")) {
                log.warn("[BusyScheduleReminderJob] AF-02: Bỏ qua giảng viên userId={} - email không hợp lệ: '{}'",
                        instructor.getUserId(), email);
                skipCount++;
                continue;
            }

            // Gửi email nhắc nhở (xử lý bất đồng bộ @Async)
            try {
                emailService.sendBusyScheduleReminderEmail(email, fullName, portalUrl, deadline);
                log.info("[BusyScheduleReminderJob] Đã gửi email nhắc nhở tới giảng viên: {} <{}>", fullName, email);
                successCount++;
            } catch (Exception e) {
                // E-2: Email Service không khả dụng hoặc lỗi khi gửi
                log.error("[BusyScheduleReminderJob] E-2: Lỗi gửi email nhắc nhở tới {} <{}>: {}",
                        fullName, email, e.getMessage());
                failCount++;
            }
        }

        // Cập nhật ngày đã gửi để phòng tránh gửi trùng (AF-03)
        lastSentFriday = today;

        // Ghi log tổng kết
        log.info("=== [BusyScheduleReminderJob] Hoàn thành tiến trình nhắc lịch bận | " +
                        "Tổng: {} | Thành công: {} | Bỏ qua (email không hợp lệ): {} | Thất bại: {} ===",
                instructors.size(), successCount, skipCount, failCount);
    }
}
