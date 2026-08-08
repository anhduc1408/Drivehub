// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\service\impl\SystemSettingServiceImpl.java
package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.SystemSettingRequest;
import vn.sep490.backend.dto.response.BulkCancelResponse;
import vn.sep490.backend.dto.response.SystemSettingResponse;
import vn.sep490.backend.entity.Booking;
import vn.sep490.backend.entity.LearnerProfile;
import vn.sep490.backend.entity.SystemSetting;
import vn.sep490.backend.enums.BookingStatus;
import vn.sep490.backend.enums.CancelRequestStatus;
import vn.sep490.backend.mapper.SystemSettingMapper;
import vn.sep490.backend.repository.BookingRepository;
import vn.sep490.backend.repository.CancelRequestRepository;
import vn.sep490.backend.repository.LearnerProfileRepository;
import vn.sep490.backend.repository.SystemSettingRepository;
import vn.sep490.backend.service.EmailService;
import vn.sep490.backend.service.SystemSettingService;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class SystemSettingServiceImpl implements SystemSettingService {

    private final SystemSettingRepository settingRepository;
    private final SystemSettingMapper settingMapper;
    private final BookingRepository bookingRepository;
    private final LearnerProfileRepository learnerProfileRepository;
    private final CancelRequestRepository cancelRequestRepository;
    private final EmailService emailService;

    @EventListener(ApplicationReadyEvent.class)
    public void initDefaultSettings() {
        log.info("Initializing default system settings...");
        seedSetting("BOOKING_OPEN_DAY", "SATURDAY", "Ngày mở đăng ký tự động (MONDAY - SUNDAY)");
        seedSetting("BOOKING_OPEN_TIME", "18:30", "Giờ mở đăng ký tự động (HH:mm)");
        seedSetting("EXAM_CONFIG_A1", "{\"randomQuestions\":25,\"timeLimit\":19,\"passingScore\":21,\"totalQuestions\":25}", "Cấu hình đề thi Hạng A1");
        seedSetting("EXAM_CONFIG_A", "{\"randomQuestions\":25,\"timeLimit\":19,\"passingScore\":23,\"totalQuestions\":25}", "Cấu hình đề thi Hạng A");
        seedSetting("EXAM_CONFIG_B_AUTO", "{\"randomQuestions\":30,\"timeLimit\":20,\"passingScore\":27,\"totalQuestions\":30}", "Cấu hình đề thi Hạng B tự động (B1)");
        seedSetting("EXAM_CONFIG_B_MANUAL", "{\"randomQuestions\":35,\"timeLimit\":22,\"passingScore\":32,\"totalQuestions\":35}", "Cấu hình đề thi Hạng B số sàn (B2)");
        log.info("System settings initialization completed.");
    }

    private void seedSetting(String key, String value, String description) {
        if (settingRepository.findBySettingKey(key).isEmpty()) {
            SystemSetting setting = SystemSetting.builder()
                    .settingKey(key)
                    .settingValue(value)
                    .description(description)
                    .build();
            setting.setIsActive(true);
            settingRepository.save(setting);
            log.info("Seeded default setting: {} -> {}", key, value);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<SystemSettingResponse> getAllSettings() {
        return settingMapper.toResponseList(settingRepository.findAll());
    }

    @Override
    @PreAuthorize("hasAnyRole('MANAGER', 'OWNER', 'ADMIN')")
    public SystemSettingResponse updateSetting(SystemSettingRequest request) {
        SystemSetting setting = settingRepository.findBySettingKey(request.settingKey())
                .orElse(SystemSetting.builder()
                        .settingKey(request.settingKey())
                        .build());

        setting.setSettingValue(request.settingValue());
        if (request.description() != null) {
            setting.setDescription(request.description());
        }
        setting.setIsActive(true);

        return settingMapper.toResponse(settingRepository.save(setting));
    }

    @Override
    @PreAuthorize("hasAnyRole('MANAGER', 'OWNER', 'ADMIN')")
    public BulkCancelResponse cancelNextWeekBookings() {
        LocalDate today = LocalDate.now();
        LocalDate nextMonday = today.with(java.time.temporal.TemporalAdjusters.next(java.time.DayOfWeek.MONDAY));
        LocalDate nextSunday = nextMonday.plusDays(6);

        log.info("[BULK-CANCEL] Initiating bulk cancel for next week ({} to {})", nextMonday, nextSunday);

        List<Booking> nextWeekBookings = bookingRepository.findByBookingDateBetweenAndStatusIn(
                nextMonday, nextSunday, Arrays.asList(BookingStatus.BOOKED, BookingStatus.PENDING_CANCEL)
        );

        long count = 0;
        for (Booking booking : nextWeekBookings) {
            try {
                // Cancel booking
                booking.setStatus(BookingStatus.CANCELLED);
                bookingRepository.save(booking);

                // Refund the learner
                Optional<LearnerProfile> learnerProfileOpt = learnerProfileRepository.findByUser_UserId(booking.getLearner().getUserId());
                if (learnerProfileOpt.isPresent()) {
                    LearnerProfile profile = learnerProfileOpt.get();
                    if (profile.getVersion() == null) {
                        profile.setVersion(0);
                    }
                    profile.setUsedSlots(Math.max(0, profile.getUsedSlots() - 1));
                    learnerProfileRepository.save(profile);
                }

                // Reject associated pending cancel requests
                cancelRequestRepository.findByBookingBookingIdAndStatus(booking.getBookingId(), CancelRequestStatus.PENDING)
                        .ifPresent(cr -> {
                            cr.setStatus(CancelRequestStatus.REJECTED);
                            cr.setSystemNote("Hủy tự động do thay đổi lịch hệ thống.");
                            cancelRequestRepository.save(cr);
                        });

                // Send email notifications
                try {
                    emailService.sendCancelRequestResultEmail(
                            booking.getLearner().getEmail(),
                            "Bị hủy do thay đổi lịch hệ thống",
                            "Lịch học ngày " + booking.getBookingDate() + " (Ca " + booking.getTimeSlot() + ") đã bị hủy bởi quản trị viên."
                    );
                } catch (Exception e) {
                    log.error("Failed to send cancel notification to learner email {}: {}", booking.getLearner().getEmail(), e.getMessage());
                }

                try {
                    emailService.sendCancelRequestResultEmail(
                            booking.getInstructor().getEmail(),
                            "Bị hủy do thay đổi lịch hệ thống",
                            "Lịch giảng dạy ngày " + booking.getBookingDate() + " (Ca " + booking.getTimeSlot() + ") đã bị hủy bởi quản trị viên."
                    );
                } catch (Exception e) {
                    log.error("Failed to send cancel notification to instructor email {}: {}", booking.getInstructor().getEmail(), e.getMessage());
                }

                count++;
            } catch (Exception e) {
                log.error("Failed to cancel booking ID {}: {}", booking.getBookingId(), e.getMessage());
            }
        }

        return new BulkCancelResponse(
                "Đã hủy thành công " + count + " lịch học của tuần tới (" + nextMonday + " đến " + nextSunday + ")",
                count
        );
    }

    @Override
    @Transactional(readOnly = true)
    public String getSettingValue(String key, String defaultValue) {
        return settingRepository.findBySettingKey(key)
                .map(SystemSetting::getSettingValue)
                .orElse(defaultValue);
    }
}
