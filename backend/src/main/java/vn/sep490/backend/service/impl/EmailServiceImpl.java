package vn.sep490.backend.service.impl;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;
import vn.sep490.backend.service.EmailService;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailServiceImpl implements EmailService {

    private final JavaMailSender javaMailSender;
    private final TemplateEngine templateEngine;

    @Async
    @Override
    public void sendOtpEmail(String toEmail, String otpCode) {
        log.info("Bắt đầu gửi OTP cho email: {}", toEmail);
        try {
            Context context = new Context();
            context.setVariable("otpCode", otpCode);

            String process = templateEngine.process("otp-email", context);

            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
            helper.setTo(toEmail);
            helper.setSubject("Mã xác thực OTP - DriveHub");
            helper.setText(process, true);

            javaMailSender.send(mimeMessage);
            log.info("Đã gửi OTP thành công cho: {}", toEmail);
        } catch (MessagingException e) {
            log.error("Lỗi khi gửi email cho {}: {}", toEmail, e.getMessage());
            throw new RuntimeException("Không thể gửi email OTP, vui lòng thử lại sau.", e);
        }
    }

    @Async
    @Override
    public void sendResetPasswordEmail(String toEmail, String resetLink) {
        log.info("Bắt đầu gửi email reset password cho: {}", toEmail);
        try {
            Context context = new Context();
            context.setVariable("resetLink", resetLink);
            String process = templateEngine.process("reset-password-email", context);
            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject("Yêu cầu đặt lại mật khẩu - DriveHub");
            helper.setText(process, true);

            javaMailSender.send(mimeMessage);
            log.info("Gửi email reset password thành công tới: {}", toEmail);
        } catch (MessagingException e) {
            log.error("Lỗi khi gửi email reset password", e);
        }
    }

    @Async
    @Override
    public void sendPaymentRejectionEmail(String toEmail, String learnerName, String feePlanName, String reason) {
        log.info("Bắt đầu gửi email từ chối thanh toán cho: {}", toEmail);
        try {
            Context context = new Context();
            context.setVariable("learnerName", learnerName);
            context.setVariable("feePlanName", feePlanName);
            context.setVariable("reason", reason);

            String process = templateEngine.process("payment-rejection-email", context);

            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
            helper.setTo(toEmail);
            helper.setSubject("Từ chối minh chứng thanh toán học phí - DriveHub");
            helper.setText(process, true);

            javaMailSender.send(mimeMessage);
            log.info("Gửi email từ chối thanh toán thành công tới: {}", toEmail);
        } catch (MessagingException e) {
            log.error("Lỗi khi gửi email từ chối thanh toán cho {}: {}", toEmail, e.getMessage());
            throw new RuntimeException("Không thể gửi email từ chối thanh toán, vui lòng thử lại sau.", e);
        }
    }

    public void sendCancelRequestResultEmail(String toEmail, String status, String reason) {
        log.info("Bắt đầu gửi email kết quả hủy lịch cho: {}", toEmail);
        try {
            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject("Kết quả yêu cầu hủy lịch học - DriveHub");

            String body = "<h3>Kết quả yêu cầu hủy lịch học của bạn:</h3>"
                    + "<p><strong>Trạng thái:</strong> " + status + "</p>"
                    + "<p><strong>Lý do:</strong> " + (reason != null ? reason : "Không có") + "</p>";
            helper.setText(body, true);

            javaMailSender.send(mimeMessage);
            log.info("Gửi email kết quả hủy lịch thành công tới: {}", toEmail);
        } catch (Exception e) {
            log.error("Lỗi khi gửi email kết quả hủy lịch", e);
        }
    }

    @Async
    @Override
    public void sendAttendanceAbsentEmail(String toEmail, String receiverName, String learnerName,
            String instructorName, java.time.LocalDate bookingDate, int timeSlot) {
        log.info("Bắt đầu gửi email vắng mặt buổi học cho: {}", toEmail);
        try {
            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject("Thông báo vắng mặt buổi thực hành lái xe - DriveHub");

            String timeSlotStr = formatTimeSlot(timeSlot);
            String body = "<h3>Kính gửi " + receiverName + ",</h3>"
                    + "<p>Hệ thống ghi nhận bạn đã vắng mặt trong buổi học thực hành lái xe:</p>"
                    + "<ul>"
                    + "<li><strong>Ngày học:</strong> " + bookingDate + "</li>"
                    + "<li><strong>Chi tiết thời gian:</strong> " + timeSlotStr + "</li>"
                    + "<li><strong>Học viên:</strong> " + learnerName + "</li>"
                    + "<li><strong>Giảng viên:</strong> " + instructorName + "</li>"
                    + "</ul>"
                    + "<p>Buổi học này đã được tự động đánh dấu là <strong>Vắng (Absent)</strong> do giảng viên không thực hiện điểm danh khi kết thúc ca học.</p>"
                    + "<p>Trân trọng,<br/>Đội ngũ DriveHub</p>";
            helper.setText(body, true);

            javaMailSender.send(mimeMessage);
            log.info("Gửi email vắng mặt thành công tới: {}", toEmail);
        } catch (Exception e) {
            log.error("Lỗi khi gửi email vắng mặt", e);
        }
    }

    public void sendCourseApprovalRequestEmail(String ownerEmail, String managerName, String courseName) {
        log.info("Gửi email yêu cầu duyệt khóa học cho: {}", ownerEmail);
        try {
            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
            helper.setTo(ownerEmail);
            helper.setSubject("Yêu cầu duyệt khóa học mới - DriveHub");
            helper.setText(
                    String.format("Manager %s yêu cầu duyệt khóa học: %s. Vui lòng đăng nhập hệ thống để xem chi tiết.",
                            managerName, courseName),
                    false);
            javaMailSender.send(mimeMessage);
        } catch (MessagingException e) {
            log.error("Lỗi khi gửi email yêu cầu duyệt", e);
        }
    }

    @Async
    @Override
    public void sendScheduleSwapNotificationEmail(String toEmail, String receiverName, String learnerName,
            String oldInstructorName, String newInstructorName, java.time.LocalDate bookingDate, int timeSlot) {
        log.info("Bắt đầu gửi email thông báo đổi lịch học cho: {}", toEmail);
        try {
            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject("Thông báo thay đổi giảng viên ca học - DriveHub");

            String timeSlotStr = formatTimeSlot(timeSlot);
            String body = "<h3>Kính gửi " + receiverName + ",</h3>"
                    + "<p>Hệ thống ghi nhận có sự thay đổi lịch dạy của giảng viên trong ca học của bạn/giảng viên:</p>"
                    + "<ul>"
                    + "<li><strong>Ngày học:</strong> " + bookingDate + "</li>"
                    + "<li><strong>Chi tiết thời gian:</strong> " + timeSlotStr + "</li>"
                    + "<li><strong>Học viên:</strong> " + (learnerName != null ? learnerName : "Không có") + "</li>"
                    + "<li><strong>Giảng viên cũ:</strong> " + oldInstructorName + "</li>"
                    + "<li><strong>Giảng viên mới:</strong> " + newInstructorName + "</li>"
                    + "</ul>"
                    + "<p>Vui lòng đăng nhập vào hệ thống DriveHub để kiểm tra lại chi tiết lịch học mới của bạn.</p>"
                    + "<p>Trân trọng,<br/>Đội ngũ DriveHub</p>";
            helper.setText(body, true);

            javaMailSender.send(mimeMessage);
            log.info("Gửi email thông báo đổi lịch học thành công tới: {}", toEmail);
        } catch (Exception e) {
            log.error("Lỗi khi gửi email thông báo đổi lịch học", e);
        }
    }

    public void sendCourseApprovalCancelEmail(String ownerEmail, String managerName, String courseName) {
        log.info("Gửi email hủy yêu cầu duyệt khóa học cho: {}", ownerEmail);
        try {
            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
            helper.setTo(ownerEmail);
            helper.setSubject("[HỦY YÊU CẦU DUYỆT] Khóa học - DriveHub");
            helper.setText(String.format(
                    "Manager %s đã rút lại yêu cầu duyệt cho khóa học: %s để tiếp tục chỉnh sửa. Vui lòng bỏ qua yêu cầu trước đó.",
                    managerName, courseName), false);
            javaMailSender.send(mimeMessage);
        } catch (MessagingException e) {
            log.error("Lỗi khi gửi email hủy yêu cầu duyệt", e);
        }
    }

    @Async
    @Override
    public void sendCourseDeactivationRequestEmail(String ownerEmail, String managerName, String courseName,
            String reason) {
        log.info("Gửi email yêu cầu ngừng hoạt động khóa học cho: {}", ownerEmail);
        try {
            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
            helper.setTo(ownerEmail);
            helper.setSubject("[YÊU CẦU DUYỆT NGỪNG HOẠT ĐỘNG] Khóa học - DriveHub");
            helper.setText(String.format(
                    "Manager %s yêu cầu ngừng hoạt động khóa học: %s.\nLý do: %s\nVui lòng đăng nhập hệ thống để xem chi tiết.",
                    managerName, courseName, reason), false);
            javaMailSender.send(mimeMessage);
        } catch (MessagingException e) {
            log.error("Lỗi khi gửi email yêu cầu ngừng hoạt động", e);
        }
    }

    @Async
    @Override
    public void sendCourseDeactivationCancelEmail(String ownerEmail, String managerName, String courseName) {
        log.info("Gửi email hủy yêu cầu ngừng hoạt động khóa học cho: {}", ownerEmail);
        try {
            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
            helper.setTo(ownerEmail);
            helper.setSubject("[HỦY YÊU CẦU NGỪNG HOẠT ĐỘNG] Khóa học - DriveHub");
            helper.setText(String.format(
                    "Manager %s đã rút lại yêu cầu ngừng hoạt động cho khóa học: %s. Khóa học tiếp tục hoạt động bình thường.",
                    managerName, courseName), false);
            javaMailSender.send(mimeMessage);
        } catch (MessagingException e) {
            log.error("Lỗi khi gửi email hủy yêu cầu ngừng hoạt động", e);
        }
    }

    @Async
    @Override
    public void sendAccountCreationEmail(String toEmail, String fullName, String rawPassword) {
        log.info("Bắt đầu gửi email tạo tài khoản cho: {}", toEmail);
        try {
            Context context = new Context();
            context.setVariable("fullName", fullName);
            context.setVariable("email", toEmail);
            context.setVariable("password", rawPassword);
            context.setVariable("loginUrl", "http://localhost:5173/login");

            String process = templateEngine.process("account-creation-email", context);

            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
            helper.setTo(toEmail);
            helper.setSubject("Tài khoản DriveHub của bạn");
            helper.setText(process, true);

            javaMailSender.send(mimeMessage);
            log.info("Gửi email tạo tài khoản thành công tới: {}", toEmail);
        } catch (MessagingException e) {
            log.error("Lỗi khi gửi email tạo tài khoản cho {}: {}", toEmail, e.getMessage());
        }
    }

    @Async
    @Override
    public void sendDatRejectionEmail(String toEmail, String instructorName, String learnerName, String reason) {
        log.info("Bắt đầu gửi email từ chối yêu cầu DAT cho: {}", toEmail);
        try {
            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject("Từ chối yêu cầu xác nhận hoàn thành DAT Đường Trường - DriveHub");

            String body = "<h3>Kính gửi Giảng viên " + instructorName + ",</h3>"
                    + "<p>Yêu cầu xác nhận hoàn thành DAT Đường Trường của học viên <strong>" + learnerName
                    + "</strong> đã bị quản lý từ chối.</p>"
                    + "<p><strong>Lý do từ chối:</strong> " + reason + "</p>"
                    + "<p>Vui lòng kiểm tra lại thông tin và gửi lại yêu cầu nếu cần thiết.</p>"
                    + "<p>Trân trọng,<br/>Ban quản lý DriveHub</p>";
            helper.setText(body, true);

            javaMailSender.send(mimeMessage);
            log.info("Gửi email từ chối DAT thành công tới: {}", toEmail);
        } catch (Exception e) {
            log.error("Lỗi khi gửi email từ chối DAT", e);
        }
    }

    @Async
    @Override
    public void sendLatePaymentApprovalEmail(String toEmail, String learnerName, String feePlanName,
            java.time.LocalDate expectedPayDate) {
        log.info("Bắt đầu gửi email đồng ý gia hạn học phí cho: {}", toEmail);
        try {
            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject("Thông báo: Chấp nhận yêu cầu gia hạn học phí - DriveHub");

            String body = "<h3>Kính gửi Học viên " + learnerName + ",</h3>"
                    + "<p>Yêu cầu xin gia hạn đóng học phí cho đợt <strong>" + feePlanName
                    + "</strong> của bạn đã được quản lý phê duyệt.</p>"
                    + "<p><strong>Hạn nộp mới mong muốn:</strong> " + expectedPayDate + "</p>"
                    + "<p>Vui lòng hoàn thành học phí đúng thời hạn đã được gia hạn.</p>"
                    + "<p>Trân trọng,<br/>Ban quản lý DriveHub</p>";
            helper.setText(body, true);

            javaMailSender.send(mimeMessage);
            log.info("Gửi email đồng ý gia hạn học phí thành công tới: {}", toEmail);
        } catch (Exception e) {
            log.error("Lỗi khi gửi email đồng ý gia hạn học phí", e);
        }
    }

    @Async
    @Override
    public void sendLatePaymentRejectionEmail(String toEmail, String learnerName, String feePlanName, String reason) {
        log.info("Bắt đầu gửi email từ chối gia hạn học phí cho: {}", toEmail);
        try {
            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject("Thông báo: Từ chối yêu cầu gia hạn học phí - DriveHub");

            String body = "<h3>Kính gửi Học viên " + learnerName + ",</h3>"
                    + "<p>Yêu cầu xin gia hạn đóng học phí cho đợt <strong>" + feePlanName
                    + "</strong> của bạn đã bị quản lý từ chối.</p>"
                    + "<p><strong>Lý do từ chối:</strong> " + reason + "</p>"
                    + "<p>Vui lòng hoàn thành học phí theo đúng thời hạn quy định ban đầu.</p>"
                    + "<p>Trân trọng,<br/>Ban quản lý DriveHub</p>";
            helper.setText(body, true);

            javaMailSender.send(mimeMessage);
            log.info("Gửi email từ chối gia hạn học phí thành công tới: {}", toEmail);
        } catch (Exception e) {
            log.error("Lỗi khi gửi email từ chối gia hạn học phí", e);
        }
    }

    @Async
    @Override
    public void sendScheduleSwapRequestEmail(String toEmail, String receiverName, String senderName,
            String swapTypeLabel, java.time.LocalDate targetDate, Integer timeSlot, String note) {
        log.info("Bắt đầu gửi email thông báo yêu cầu đổi lịch dạy cho: {}", toEmail);
        try {
            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject("Yêu cầu đổi lịch giảng dạy mới - DriveHub");

            String timeSlotStr = (timeSlot == null)
                    ? (swapTypeLabel != null && swapTypeLabel.toLowerCase().contains("tuần") ? "Cả tuần" : "Cả ngày")
                    : formatTimeSlot(timeSlot);
            String body = "<h3>Kính gửi Giảng viên " + receiverName + ",</h3>"
                    + "<p>Bạn vừa nhận được một yêu cầu đổi lịch giảng dạy từ giảng viên <strong>" + senderName
                    + "</strong>:</p>"
                    + "<ul>"
                    + "<li><strong>Phạm vi đổi:</strong> " + swapTypeLabel + "</li>"
                    + "<li><strong>Ngày đổi:</strong> " + targetDate + "</li>"
                    + "<li><strong>Chi tiết thời gian:</strong> " + timeSlotStr + "</li>"
                    + "<li><strong>Ghi chú:</strong> " + (note != null && !note.trim().isEmpty() ? note : "Không có")
                    + "</li>"
                    + "</ul>"
                    + "<p>Vui lòng đăng nhập vào hệ thống DriveHub để phản hồi (Đồng ý/Từ chối) yêu cầu này.</p>"
                    + "<p>Trân trọng,<br/>Đội ngũ DriveHub</p>";
            helper.setText(body, true);

            javaMailSender.send(mimeMessage);
            log.info("Gửi email thông báo yêu cầu đổi lịch dạy thành công tới: {}", toEmail);
        } catch (Exception e) {
            log.error("Lỗi khi gửi email thông báo yêu cầu đổi lịch dạy", e);
        }
    }

    @Async
    @Override
    public void sendScheduleSwapApprovalEmail(String toEmail, String senderName, String receiverName,
            String swapTypeLabel, java.time.LocalDate targetDate, Integer timeSlot) {
        log.info("Bắt đầu gửi email thông báo duyệt đổi lịch dạy cho: {}", toEmail);
        try {
            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject("Thông báo: Yêu cầu đổi lịch dạy ĐÃ ĐƯỢC ĐỒNG Ý - DriveHub");

            String timeSlotStr = (timeSlot == null)
                    ? (swapTypeLabel != null && swapTypeLabel.toLowerCase().contains("tuần") ? "Cả tuần" : "Cả ngày")
                    : formatTimeSlot(timeSlot);
            String body = "<h3>Kính gửi Giảng viên " + senderName + ",</h3>"
                    + "<p>Yêu cầu đổi lịch giảng dạy của bạn đã được đồng ý bởi giảng viên <strong>" + receiverName
                    + "</strong>:</p>"
                    + "<ul>"
                    + "<li><strong>Phạm vi đổi:</strong> " + swapTypeLabel + "</li>"
                    + "<li><strong>Ngày đổi:</strong> " + targetDate + "</li>"
                    + "<li><strong>Chi tiết thời gian:</strong> " + timeSlotStr + "</li>"
                    + "</ul>"
                    + "<p>Hệ thống đã tự động cập nhật lịch dạy tương ứng cho cả hai giảng viên và gửi thông báo tới các học viên liên quan.</p>"
                    + "<p>Vui lòng đăng nhập vào hệ thống DriveHub để kiểm tra lại lịch dạy mới của bạn.</p>"
                    + "<p>Trân trọng,<br/>Đội ngũ DriveHub</p>";
            helper.setText(body, true);

            javaMailSender.send(mimeMessage);
            log.info("Gửi email thông báo duyệt đổi lịch dạy thành công tới: {}", toEmail);
        } catch (Exception e) {
            log.error("Lỗi khi gửi email thông báo duyệt đổi lịch dạy", e);
        }
    }

    @Async
    @Override
    public void sendScheduleSwapRejectionEmail(String toEmail, String senderName, String receiverName,
            String swapTypeLabel, java.time.LocalDate targetDate, Integer timeSlot, String reason) {
        log.info("Bắt đầu gửi email thông báo từ chối đổi lịch dạy cho: {}", toEmail);
        try {
            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject("Thông báo: Yêu cầu đổi lịch dạy BỊ TỪ CHỐI - DriveHub");

            String timeSlotStr = (timeSlot == null)
                    ? (swapTypeLabel != null && swapTypeLabel.toLowerCase().contains("tuần") ? "Cả tuần" : "Cả ngày")
                    : formatTimeSlot(timeSlot);
            String body = "<h3>Kính gửi Giảng viên " + senderName + ",</h3>"
                    + "<p>Yêu cầu đổi lịch giảng dạy của bạn đã bị từ chối bởi giảng viên <strong>" + receiverName
                    + "</strong>:</p>"
                    + "<ul>"
                    + "<li><strong>Phạm vi đổi:</strong> " + swapTypeLabel + "</li>"
                    + "<li><strong>Ngày đổi:</strong> " + targetDate + "</li>"
                    + "<li><strong>Chi tiết thời gian:</strong> " + timeSlotStr + "</li>"
                    + "<li><strong>Lý do từ chối:</strong> <span style=\"color: red;\">" + reason + "</span></li>"
                    + "</ul>"
                    + "<p>Lịch dạy ban đầu của bạn vẫn được giữ nguyên không thay đổi.</p>"
                    + "<p>Trân trọng,<br/>Đội ngũ DriveHub</p>";
            helper.setText(body, true);

            javaMailSender.send(mimeMessage);
            log.info("Gửi email thông báo từ chối đổi lịch dạy thành công tới: {}", toEmail);
        } catch (Exception e) {
            log.error("Lỗi khi gửi email thông báo từ chối đổi lịch dạy", e);
        }
    }

    private String formatTimeSlot(Integer timeSlot) {
        if (timeSlot == null) {
            return "Cả ngày";
        }
        String timeStr = switch (timeSlot) {
            case 1 -> "7-8h";
            case 2 -> "8-9h";
            case 3 -> "9-10h";
            case 4 -> "10-11h";
            case 5 -> "11-12h";
            case 6 -> "12-13h";
            case 7 -> "13-14h";
            case 8 -> "14-15h";
            case 9 -> "15-16h";
            case 10 -> "16-17h";
            case 11 -> "17-18h";
            case 12 -> "18-19h";
            default -> "";
        };
        return "Ca " + timeSlot + (!timeStr.isEmpty() ? " (" + timeStr + ")" : "");
    }

    // UC: Auto Send Saturday Busy Schedule Reminder
    // Gửi email nhắc nhở giảng viên nộp lịch bận trước 18:30 thứ Bảy
    @Async
    @Override
    public void sendBusyScheduleReminderEmail(String toEmail, String instructorName, String portalUrl, String deadline) {
        log.info("Bắt đầu gửi email nhắc lịch bận cho giảng viên: {}", toEmail);
        try {
            Context context = new Context();
            context.setVariable("instructorName", instructorName);
            context.setVariable("portalUrl", portalUrl);
            context.setVariable("deadline", deadline);
            // Thời điểm gửi email (Thứ Sáu 18:30)
            String sendTime = java.time.LocalDateTime.now()
                    .format(java.time.format.DateTimeFormatter.ofPattern("EEEE, dd/MM/yyyy HH:mm", new java.util.Locale("vi", "VN")));
            context.setVariable("sendTime", sendTime);

            String process = templateEngine.process("busy-schedule-reminder-email", context);

            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
            helper.setTo(toEmail);
            helper.setSubject("[NHẮC NHỞ KHẨN] Nộp lịch bận trước 18:30 Thứ Bảy - DriveHub");
            helper.setText(process, true);

            javaMailSender.send(mimeMessage);
            log.info("Gửi email nhắc lịch bận thành công tới giảng viên: {}", toEmail);
        } catch (MessagingException e) {
            log.error("Lỗi khi gửi email nhắc lịch bận cho {}: {}", toEmail, e.getMessage());
            throw new RuntimeException("Không thể gửi email nhắc lịch bận cho " + toEmail, e);
        }
    }

    // UC: Submit Emergency Leave — Thông báo học viên bị hủy ca học
    @Async
    @Override
    public void sendEmergencyLeaveStudentEmail(String toEmail, String studentName, String instructorName,
            String leaveDate, String timeSlotLabel, String reason, String evidenceUrl) {
        log.info("Bắt đầu gửi email thông báo hủy ca khẩn cấp cho học viên: {}", toEmail);
        try {
            Context context = new Context();
            context.setVariable("studentName", studentName);
            context.setVariable("instructorName", instructorName);
            context.setVariable("leaveDate", leaveDate);
            context.setVariable("timeSlotLabel", timeSlotLabel);
            context.setVariable("reason", reason != null && !reason.trim().isEmpty() ? reason : "Không có lý do cụ thể");
            context.setVariable("evidenceUrl", evidenceUrl);

            String process = templateEngine.process("emergency-leave-student-email", context);

            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
            helper.setTo(toEmail);
            helper.setSubject("[THÔNG BÁO] Giảng viên báo bận — Ca học của bạn đã bị hủy - DriveHub");
            helper.setText(process, true);

            javaMailSender.send(mimeMessage);
            log.info("Gửi email hủy ca khẩn cấp thành công tới học viên: {}", toEmail);
        } catch (Exception e) {
            log.error("Lỗi khi gửi email hủy ca khẩn cấp cho học viên {}: {}", toEmail, e.getMessage());
        }
    }

    // UC: Submit Emergency Leave — Thông báo quản lý (informational only)
    @Async
    @Override
    public void sendEmergencyLeaveManagerEmail(String toEmail, String managerName, String instructorName,
            String leaveDate, String leaveTypeLabel, String timeSlotLabel,
            int affectedCount, String reason, String evidenceUrl) {
        log.info("Bắt đầu gửi email thông báo nghỉ khẩn cấp cho quản lý: {}", toEmail);
        try {
            Context context = new Context();
            context.setVariable("managerName", managerName);
            context.setVariable("instructorName", instructorName);
            context.setVariable("leaveDate", leaveDate);
            context.setVariable("leaveTypeLabel", leaveTypeLabel);
            context.setVariable("timeSlotLabel", timeSlotLabel);
            context.setVariable("affectedCount", affectedCount);
            context.setVariable("reason", reason != null && !reason.trim().isEmpty() ? reason : "Không có lý do cụ thể");
            context.setVariable("evidenceUrl", evidenceUrl);

            String process = templateEngine.process("emergency-leave-manager-email", context);

            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
            helper.setTo(toEmail);
            helper.setSubject("[THÔNG BÁO] Giảng viên " + instructorName + " báo nghỉ khẩn cấp - DriveHub");
            helper.setText(process, true);

            javaMailSender.send(mimeMessage);
            log.info("Gửi email thông báo nghỉ khẩn cấp thành công tới quản lý: {}", toEmail);
        } catch (Exception e) {
            log.error("Lỗi khi gửi email thông báo nghỉ khẩn cấp cho quản lý {}: {}", toEmail, e.getMessage());
        }
    }

    // UC 3.3.1.70: Gửi email nhắc giảng viên điểm danh (sau 30p ca học kết thúc, 1 lần duy nhất)
    @Async
    @Override
    public void sendAttendanceReminderEmail(String toEmail, String instructorName,
            String learnerName, java.time.LocalDate bookingDate, int timeSlot, String portalUrl) {
        log.info("[AttendanceReminder] Gửi email nhắc điểm danh tới giảng viên: {}", toEmail);
        try {
            Context context = new Context();
            context.setVariable("instructorName", instructorName);
            context.setVariable("learnerName", learnerName);
            context.setVariable("bookingDate",
                    bookingDate.format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy")));
            context.setVariable("timeSlotLabel", formatTimeSlot(timeSlot));
            context.setVariable("portalUrl", portalUrl);

            String process = templateEngine.process("attendance-reminder-email", context);

            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
            helper.setTo(toEmail);
            helper.setSubject("[NHẮC ĐIỂM DANH] Buổi học chưa được điểm danh - DriveHub");
            helper.setText(process, true);

            javaMailSender.send(mimeMessage);
            log.info("[AttendanceReminder] Gửi email nhắc điểm danh thành công tới: {}", toEmail);
        } catch (Exception e) {
            log.error("[AttendanceReminder] Lỗi gửi email nhắc điểm danh cho {}: {}", toEmail, e.getMessage());
            throw new RuntimeException("Lỗi gửi email nhắc điểm danh", e);
        }
    }

    // UC 3.3.1.70: Gửi email yêu cầu học viên đánh giá buổi học (1 lần duy nhất)
    @Async
    @Override
    public void sendFeedbackRequestEmail(String toEmail, String learnerName,
            String instructorName, java.time.LocalDate bookingDate, int timeSlot, String portalUrl) {
        log.info("[FeedbackRequest] Gửi email yêu cầu feedback tới học viên: {}", toEmail);
        try {
            Context context = new Context();
            context.setVariable("learnerName", learnerName);
            context.setVariable("instructorName", instructorName);
            context.setVariable("bookingDate",
                    bookingDate.format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy")));
            context.setVariable("timeSlotLabel", formatTimeSlot(timeSlot));
            context.setVariable("feedbackUrl", portalUrl + "/feedback");

            String process = templateEngine.process("feedback-request-email", context);

            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
            helper.setTo(toEmail);
            helper.setSubject("[DRIVEHUB] Hãy đánh giá buổi học hôm nay của bạn!");
            helper.setText(process, true);

            javaMailSender.send(mimeMessage);
            log.info("[FeedbackRequest] Gửi email yêu cầu feedback thành công tới: {}", toEmail);
        } catch (Exception e) {
            log.error("[FeedbackRequest] Lỗi gửi email feedback cho {}: {}", toEmail, e.getMessage());
            throw new RuntimeException("Lỗi gửi email yêu cầu feedback", e);
        }
    }

    @Async
    @Override
    public void sendComplaintResultEmail(String toEmail, String submitterName, String title, String status, String notes) {
        log.info("Bắt đầu gửi email kết quả giải quyết khiếu nại cho: {}", toEmail);
        try {
            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject("Kết quả giải quyết đơn khiếu nại - DriveHub");

            String statusLabel = status.equalsIgnoreCase("APPROVED") ? "Đã duyệt (Chấp nhận)" : "Từ chối";
            String body = "<h3>Kính gửi " + submitterName + ",</h3>"
                    + "<p>Ban quản lý đã xử lý đơn khiếu nại của bạn:</p>"
                    + "<ul>"
                    + "<li><strong>Tiêu đề đơn:</strong> " + title + "</li>"
                    + "<li><strong>Kết quả xử lý:</strong> <span style=\"color: " + (status.equalsIgnoreCase("APPROVED") ? "green" : "red") + "; font-weight: bold;\">" + statusLabel + "</span></li>"
                    + "<li><strong>Ghi chú từ người duyệt:</strong> " + (notes != null && !notes.trim().isEmpty() ? notes : "Không có") + "</li>"
                    + "</ul>"
                    + "<p>Mọi thắc mắc vui lòng liên hệ bộ phận hỗ trợ hoặc phản hồi qua hệ thống.</p>"
                    + "<p>Trân trọng,<br/>Ban quản lý DriveHub</p>";
            helper.setText(body, true);

            javaMailSender.send(mimeMessage);
            log.info("Gửi email kết quả giải quyết khiếu nại thành công tới: {}", toEmail);
        } catch (Exception e) {
            log.error("Lỗi khi gửi email kết quả giải quyết khiếu nại", e);
        }
    }
}