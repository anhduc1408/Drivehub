package vn.sep490.backend.job;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.entity.Enrollment;
import vn.sep490.backend.enums.ProfileStatus;
import vn.sep490.backend.repository.EnrollmentRepository;
import vn.sep490.backend.service.NotificationService;
import vn.sep490.backend.repository.ProfileAuditLogRepository;
import vn.sep490.backend.entity.ProfileAuditLog;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Arrays;
import java.util.Date;
import java.util.List;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class MedicalExamExpirationJob {

    static final Logger log = LoggerFactory.getLogger(MedicalExamExpirationJob.class);

    EnrollmentRepository enrollmentRepository;
    ProfileAuditLogRepository profileAuditLogRepository;
    vn.sep490.backend.repository.NotificationCampaignRepository notificationCampaignRepository;
    vn.sep490.backend.repository.UserNotificationRepository userNotificationRepository;

    // @Scheduled(cron = "0 0 2 * * ?") // Chạy lúc 2h sáng mỗi ngày
    @Scheduled(cron = "0 * * * * ?") // Chạy mỗi 1 phút 1 lần

    @Transactional
    public void checkExpiredMedicalExams() {
        log.info("Starting MedicalExamExpirationJob to check expired medical exams...");

        // Ngày hiện tại trừ đi 6 tháng
        LocalDate expirationLocalDate = LocalDate.now().minusMonths(6);
        Date expirationDate = Date.from(expirationLocalDate.atStartOfDay(ZoneId.systemDefault()).toInstant());

        List<String> activeStatuses = Arrays.asList(
                ProfileStatus.DRAFTING.name(),
                ProfileStatus.PENDING_SALE_REVIEW.name(),
                ProfileStatus.APPROVED_IDENTITY.name());

        List<Enrollment> expiredProfiles = enrollmentRepository.findExpiredMedicalExams(expirationDate,
                activeStatuses);

        if (expiredProfiles.isEmpty()) {
            log.info("No expired medical exams found.");
            return;
        }

        log.info("Found {} profiles with expired medical exams. Processing...", expiredProfiles.size());

        for (Enrollment profile : expiredProfiles) {
            try {
                // Đổi trạng thái
                profile.setMedicalStatus("MEDICAL_EXPIRED");
                profile.setProfileStatus(ProfileStatus.REJECTED);
                profile.setRejectionReason(
                        "Giấy khám sức khỏe đã quá hạn 6 tháng. Hệ thống tự động từ chối, vui lòng cập nhật lại giấy khám sức khỏe mới.");

                enrollmentRepository.save(profile);

                // Lưu audit log
                ProfileAuditLog auditLog = ProfileAuditLog.builder()
                        .enrollment(profile)
                        .actionType("AUTO_REJECT")
                        .timestamp(LocalDateTime.now())
                        .ipAddress("SYSTEM")
                        .build();
                profileAuditLogRepository.save(auditLog);

                // Gửi thông báo cho Learner
                if (profile.getLearner() != null) {
                    sendNotification(
                            profile.getLearner(),
                            "Hồ sơ bị từ chối do quá hạn GKSK",
                            "Giấy khám sức khỏe trong hồ sơ đăng ký khóa học " + profile.getCourse().getName()
                                    + " của bạn đã quá 6 tháng. Vui lòng cập nhật giấy mới.");
                }

                // Gửi thông báo cho Sale nếu có
                if (profile.getSale() != null) {
                    sendNotification(
                            profile.getSale(),
                            "Hồ sơ học viên quá hạn GKSK",
                            "Hồ sơ của học viên "
                                    + (profile.getLearner() != null
                                                    ? profile.getLearner().getFullName()
                                                    : "N/A")
                                    + " đã tự động bị từ chối do Giấy khám sức khỏe quá hạn 6 tháng.");
                }
            } catch (Exception e) {
                log.error("Error processing expired medical exam for profile ID {}", profile.getEnrollmentId(), e);
            }
        }

        log.info("MedicalExamExpirationJob completed.");
    }

    private void sendNotification(vn.sep490.backend.entity.User user, String title, String content) {
        vn.sep490.backend.entity.NotificationCampaign campaign = vn.sep490.backend.entity.NotificationCampaign.builder()
                .title(title)
                .content(content)
                .channel(vn.sep490.backend.enums.NotificationChannel.IN_APP)
                .targetType(vn.sep490.backend.enums.TargetType.INDIVIDUAL)
                .targetValue(String.valueOf(user.getUserId()))
                .build();
        campaign.setIsActive(true);
        campaign = notificationCampaignRepository.save(campaign);

        vn.sep490.backend.entity.UserNotification userNotification = vn.sep490.backend.entity.UserNotification.builder()
                .campaign(campaign)
                .user(user)
                .isRead(false)
                .build();
        userNotification.setIsActive(true);
        userNotificationRepository.save(userNotification);
    }
}
