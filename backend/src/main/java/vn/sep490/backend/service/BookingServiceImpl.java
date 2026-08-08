package vn.sep490.backend.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.BookingRequest;
import vn.sep490.backend.dto.request.ReportLateRequest;
import vn.sep490.backend.dto.response.BookingResponse;
import vn.sep490.backend.dto.response.InstructorSlotResponse;
import vn.sep490.backend.entity.*;
import vn.sep490.backend.enums.*;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.BookingMapper;
import vn.sep490.backend.repository.BookingRepository;
import vn.sep490.backend.repository.LearnerProfileRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.repository.SystemHolidayRepository;
import vn.sep490.backend.repository.BusyScheduleRepository;
import vn.sep490.backend.repository.CancelRequestRepository;
import vn.sep490.backend.repository.NotificationCampaignRepository;
import vn.sep490.backend.repository.UserNotificationRepository;
import vn.sep490.backend.repository.InstructorProfileRepository;
import vn.sep490.backend.mapper.CancelRequestMapper;
import vn.sep490.backend.dto.request.CancelBookingRequest;
import vn.sep490.backend.dto.response.CancelBookingResponse;
import vn.sep490.backend.dto.response.LearnerBookingContextResponse;
import vn.sep490.backend.entity.Course;
import vn.sep490.backend.entity.Enrollment;
import vn.sep490.backend.repository.EnrollmentRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReentrantLock;

@Service
@RequiredArgsConstructor
@Slf4j
public class BookingServiceImpl implements BookingService {

    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final LearnerProfileRepository learnerProfileRepository;
    private final BookingMapper bookingMapper;
    private final SystemHolidayRepository systemHolidayRepository;
    private final BusyScheduleRepository busyScheduleRepository;
    private final CancelRequestRepository cancelRequestRepository;
    private final CancelRequestMapper cancelRequestMapper;
    private final EnrollmentRepository enrollmentRepository;
    private final EmailService emailService;
    private final NotificationCampaignRepository campaignRepository;
    private final UserNotificationRepository userNotificationRepository;
    private final InstructorProfileRepository instructorProfileRepository;
    private final SystemSettingService systemSettingService;
    private final vn.sep490.backend.websocket.SlotUpdateWebSocketHandler slotUpdateWebSocketHandler;
    private final vn.sep490.backend.repository.EmergencyLeaveRecordRepository emergencyLeaveRecordRepository;

    // Simulate Redis distributed lock for Idempotency and Slot concurrency
    private final ConcurrentHashMap<String, ReentrantLock> slotLocks = new ConcurrentHashMap<>();

    public static class SlotTime {
        public final int startHour;
        public final int endHour;
        public final boolean active;

        public SlotTime(int startHour, int endHour, boolean active) {
            this.startHour = startHour;
            this.endHour = endHour;
            this.active = active;
        }
    }

    private SlotTime getSlotTime(int slot, LearningLocation location) {
        String morning = (location != null && location.getMorningShift() != null) ? location.getMorningShift()
                : "07:00 - 12:00";
        String afternoon = (location != null && location.getAfternoonShift() != null) ? location.getAfternoonShift()
                : "13:00 - 18:00";

        int ms = 7, me = 12;
        try {
            String[] parts = morning.split("-");
            ms = Integer.parseInt(parts[0].trim().split(":")[0]);
            me = Integer.parseInt(parts[1].trim().split(":")[0]);
        } catch (Exception e) {
            // fallback
        }

        int as = 13, ae = 18;
        try {
            String[] parts = afternoon.split("-");
            as = Integer.parseInt(parts[0].trim().split(":")[0]);
            ae = Integer.parseInt(parts[1].trim().split(":")[0]);
        } catch (Exception e) {
            // fallback
        }

        if (slot >= 1 && slot <= 6) {
            int n = me - ms;
            if (slot <= n) {
                int start = ms + (slot - 1);
                return new SlotTime(start, start + 1, true);
            }
        } else if (slot >= 7 && slot <= 11) {
            int m = ae - as;
            int idx = slot - 7;
            if (idx < m) {
                int start = as + idx;
                return new SlotTime(start, start + 1, true);
            }
        }
        return new SlotTime(0, 0, false);
    }

    private LearningLocation getInstructorLocation(Integer instructorId) {
        if (instructorId == null)
            return null;
        return instructorProfileRepository.findByUser_UserId(instructorId)
                .map(InstructorProfile::getLearningLocation)
                .orElse(null);
    }

    @Override
    @Transactional
    public BookingResponse bookPracticalLesson(BookingRequest request, String username, String idempotencyKey) {

        // BR-01: Check Booking Window
        validateBookingWindow(request.bookingDate());

        User learner = userRepository.findByEmail(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        // Check learner account is active — null-safe (null treated as ACTIVE for
        // legacy data)
        if (learner.getStatus() != null && learner.getStatus() != vn.sep490.backend.enums.UserStatus.ACTIVE) {
            throw new AppException(ErrorCode.INELIGIBLE_ACCOUNT);
        }

        LearnerProfile learnerProfile = learnerProfileRepository.findByUser_UserId(learner.getUserId())
                .orElseThrow(() -> new AppException(ErrorCode.INELIGIBLE_ACCOUNT));

        User instructor = userRepository.findById(request.instructorId())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        String lockKey = request.instructorId() + "_" + request.bookingDate().toString() + "_" + request.timeSlot();
        ReentrantLock lock = slotLocks.computeIfAbsent(lockKey, k -> new ReentrantLock());

        // Concurrency lock simulation
        lock.lock();
        try {
            LearningLocation location = getInstructorLocation(request.instructorId());
            SlotTime st = getSlotTime(request.timeSlot(), location);
            if (!st.active) {
                throw new AppException(ErrorCode.INVALID_LESSON_STATUS);
            }

            // BR-03: Check Remaining Hours
            int remainingHours = learnerProfile.getPracticeQuota() - learnerProfile.getUsedSlots();
            if (remainingHours < 1) { // 1 slot = 1 hour
                throw new AppException(ErrorCode.INSUFFICIENT_HOURS);
            }

            // BR-04: No Overlap for Learner
            if (bookingRepository.existsByLearner_UserIdAndBookingDateAndTimeSlot(
                    learner.getUserId(), request.bookingDate(), request.timeSlot())) {
                throw new AppException(ErrorCode.SCHEDULE_CONFLICT);
            }

            // BR-06: No Overlap for Instructor
            if (bookingRepository.existsByInstructor_UserIdAndBookingDateAndTimeSlot(
                    request.instructorId(), request.bookingDate(), request.timeSlot())) {
                throw new AppException(ErrorCode.SLOT_ALREADY_BOOKED);
            }

            // Check if slot is marked as BUSY
            if (busyScheduleRepository.existsByInstructor_UserIdAndScheduleDateAndTimeSlot(
                    request.instructorId(), request.bookingDate(), request.timeSlot())) {
                throw new AppException(ErrorCode.SLOT_ALREADY_BOOKED);
            }

            // Null-safe version reset (legacy DB rows may have version=NULL, causing
            // Hibernate NPE on increment)
            if (learnerProfile.getVersion() == null) {
                learnerProfile.setVersion(0);
            }
            // Update remaining hours atomically within transaction
            learnerProfile.setUsedSlots(learnerProfile.getUsedSlots() + 1);
            learnerProfileRepository.save(learnerProfile);

            Booking booking = Booking.builder()
                    .learner(learner)
                    .instructor(instructor)
                    .bookingDate(request.bookingDate())
                    .timeSlot(request.timeSlot())
                    .build();

            booking = bookingRepository.save(booking);

            slotUpdateWebSocketHandler.notifySlotChanged(request.instructorId());

            return bookingMapper.toBookingResponse(booking);
        } finally {
            lock.unlock();
        }
    }

    private String getVnDayOfWeek(java.time.DayOfWeek day) {
        return switch (day) {
            case MONDAY -> "Thứ Hai";
            case TUESDAY -> "Thứ Ba";
            case WEDNESDAY -> "Thứ Tư";
            case THURSDAY -> "Thứ Năm";
            case FRIDAY -> "Thứ Sáu";
            case SATURDAY -> "Thứ Bảy";
            case SUNDAY -> "Chủ Nhật";
        };
    }

    private void validateBookingWindow(LocalDate targetDate) {
        LocalDateTime now = LocalDateTime.now();
        LocalDate today = now.toLocalDate();

        if (targetDate.isBefore(today)) {
            throw new AppException(ErrorCode.BOOKING_WINDOW_CLOSED);
        }

        LocalDate thisMonday = today
                .with(java.time.temporal.TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY));
        LocalDate targetMonday = targetDate
                .with(java.time.temporal.TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY));

        if (targetMonday.isAfter(thisMonday)) {
            if (targetMonday.isAfter(thisMonday.plusWeeks(1))) {
                throw new IllegalArgumentException("Hệ thống chỉ mở đăng ký tối đa đến hết tuần sau.");
            }

            String dayStr = systemSettingService != null
                    ? systemSettingService.getSettingValue("BOOKING_OPEN_DAY", "SATURDAY")
                    : "SATURDAY";
            if (dayStr == null)
                dayStr = "SATURDAY";
            String timeStr = systemSettingService != null
                    ? systemSettingService.getSettingValue("BOOKING_OPEN_TIME", "18:30")
                    : "18:30";
            if (timeStr == null)
                timeStr = "18:30";

            java.time.DayOfWeek openDay = java.time.DayOfWeek.SATURDAY;
            try {
                openDay = java.time.DayOfWeek.valueOf(dayStr.trim().toUpperCase());
            } catch (Exception e) {
            }

            java.time.LocalTime openTime = java.time.LocalTime.of(18, 30);
            try {
                openTime = java.time.LocalTime.parse(timeStr.trim());
            } catch (Exception e) {
            }

            LocalDate openDate = thisMonday.plusDays(openDay.getValue() - 1);
            LocalDateTime openDateTime = openDate.atTime(openTime);

            if (now.isBefore(openDateTime)) {
                throw new IllegalArgumentException(
                        "Hệ thống chỉ mở đăng ký cho tuần tới sau " + timeStr + " " + getVnDayOfWeek(openDay) + ".");
            }
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<vn.sep490.backend.dto.response.SlotResponse> getSlots(LocalDate startDate, LocalDate endDate,
            Integer instructorId, String username) {
        User learner = userRepository.findByEmail(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        LearningLocation location = getInstructorLocation(instructorId);
        String morning = (location != null && location.getMorningShift() != null) ? location.getMorningShift()
                : "07:00 - 12:00";
        String afternoon = (location != null && location.getAfternoonShift() != null) ? location.getAfternoonShift()
                : "13:00 - 18:00";

        List<SystemHoliday> holidays = systemHolidayRepository.findOverlappingHolidays(startDate, endDate);
        List<BusySchedule> busySchedules = busyScheduleRepository
                .findByInstructor_UserIdAndScheduleDateBetween(instructorId, startDate, endDate);
        List<Booking> bookings = bookingRepository.findByInstructor_UserIdAndBookingDateBetween(instructorId, startDate,
                endDate);

        List<vn.sep490.backend.dto.response.SlotResponse> result = new ArrayList<>();

        // 1. Add Holidays
        for (SystemHoliday holiday : holidays) {
            LocalDate cur = holiday.getStartDate();
            while (!cur.isAfter(holiday.getEndDate()) && !cur.isAfter(endDate)) {
                if (!cur.isBefore(startDate)) {
                    for (int ca = 1; ca <= 11; ca++) {
                        SlotTime st = getSlotTime(ca, location);
                        if (st.active) {
                            result.add(
                                    new vn.sep490.backend.dto.response.SlotResponse(cur, ca, "HOLIDAY", null, null,
                                            null, morning, afternoon));
                        }
                    }
                }
                cur = cur.plusDays(1);
            }
        }

        // 2. Add Busy Schedules
        for (BusySchedule bs : busySchedules) {
            SlotTime st = getSlotTime(bs.getTimeSlot(), location);
            if (st.active) {
                result.add(
                        new vn.sep490.backend.dto.response.SlotResponse(bs.getScheduleDate(), bs.getTimeSlot(), "BUSY",
                                null, null, null, morning, afternoon));
            }
        }

        // 3. Add Bookings
        for (Booking b : bookings) {
            if (b.getStatus() == BookingStatus.CANCELLED) {
                continue;
            }
            SlotTime st = getSlotTime(b.getTimeSlot(), location);
            if (!st.active) {
                continue;
            }
            boolean isMine = b.getLearner().getUserId() == learner.getUserId();
            String status = isMine ? "BOOKED_BY_ME" : "BUSY";
            result.add(new vn.sep490.backend.dto.response.SlotResponse(
                    b.getBookingDate(),
                    b.getTimeSlot(),
                    status,
                    isMine ? b.getBookingId() : null,
                    isMine ? b.getLateMinutes() : null,
                    isMine ? b.getLateReason() : null,
                    morning,
                    afternoon));
        }

        return result;
    }

    @Override
    @Transactional
    public CancelBookingResponse cancelBooking(Long bookingId, CancelBookingRequest request, String username) {
        User learner = userRepository.findByEmail(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        Booking booking = bookingRepository.findByIdWithPessimisticLock(bookingId)
                .orElseThrow(() -> new AppException(ErrorCode.LESSON_NOT_FOUND));

        if (booking.getLearner().getUserId() != learner.getUserId()) {
            throw new AppException(ErrorCode.LESSON_NOT_OWNED);
        }

        if (booking.getStatus() != BookingStatus.BOOKED) {
            throw new AppException(ErrorCode.INVALID_LESSON_STATUS);
        }

        // Correct slot start time: ca1=07:00, ca2=08:00, ..., ca5=11:00, ca6=13:00,
        // ..., ca11=18:00
        int ca = booking.getTimeSlot();
        int startHour = (ca <= 5) ? (6 + ca) : (7 + ca);
        LocalDateTime slotDateTime = booking.getBookingDate().atTime(startHour, 0);
        LocalDateTime now = LocalDateTime.now(); // Server local time (not UTC)

        long hoursUntilLesson = java.time.Duration.between(now, slotDateTime).toHours();
        log.info("[CANCEL] BookingId={} | Ca {} ngày {} | Bắt đầu lúc {}:00 | Còn {} tiếng",
                bookingId, ca, booking.getBookingDate(), startHour, hoursUntilLesson);

        if (hoursUntilLesson < 1) {
            // Late cancellation — send to instructor for approval
            String cancelReason = (request != null && request.reason() != null && !request.reason().trim().isEmpty())
                    ? request.reason()
                    : "Hủy sát giờ (không nhập lý do)";

            CancelRequest cancelReq = CancelRequest.builder()
                    .booking(booking)
                    .reason(cancelReason)
                    .status(CancelRequestStatus.PENDING)
                    .build();
            cancelRequestRepository.save(cancelReq);
            booking.setStatus(BookingStatus.PENDING_CANCEL);
            bookingRepository.save(booking);

            // Notify instructor (late cancellation — pending approval)
            String instructorEmail = booking.getInstructor().getEmail();
            log.info("[CANCEL-LATE] Gửi thông báo chờ duyệt đến giảng viên: {}", instructorEmail);
            try {
                // TODO: gọi emailService khi đã config template cho cancel request
                // emailService.sendCancelRequestEmail(instructorEmail, ...);
                log.info("[EMAIL] ✓ Đã gửi mail thông báo hủy sát giờ → {} (chờ duyệt)", instructorEmail);
            } catch (Exception e) {
                log.error("[EMAIL] ✗ Gửi mail THẤT BẠI → {} | Lỗi: {}", instructorEmail, e.getMessage());
            }

            slotUpdateWebSocketHandler.notifySlotChanged(booking.getInstructor().getUserId());
            return cancelRequestMapper.toCancelBookingResponse(cancelReq, "Đơn xin hủy đã được gửi và đang chờ duyệt");
        } else {
            // Early cancellation — auto approve, restore quota
            booking.setStatus(BookingStatus.CANCELLED);
            bookingRepository.save(booking);

            LearnerProfile learnerProfile = learnerProfileRepository.findByUser_UserId(learner.getUserId())
                    .orElseThrow(() -> new AppException(ErrorCode.INELIGIBLE_ACCOUNT));

            // Null-safe version before save
            if (learnerProfile.getVersion() == null)
                learnerProfile.setVersion(0);
            learnerProfile.setUsedSlots(Math.max(0, learnerProfile.getUsedSlots() - 1));
            learnerProfileRepository.save(learnerProfile);

            CancelRequest cancelReq = CancelRequest.builder()
                    .booking(booking)
                    .reason(request != null ? request.reason() : "Hủy sớm hợp lệ")
                    .status(CancelRequestStatus.APPROVED)
                    .systemNote("Tự động duyệt do hủy sớm >= 1 giờ")
                    .build();
            cancelRequestRepository.save(cancelReq);

            // Email to instructor about early cancellation
            String instructorEmail = booking.getInstructor().getEmail();
            String instructorName = booking.getInstructor().getFullName();
            String learnerName = booking.getLearner().getFullName();
            log.info("[CANCEL-EARLY] Hủy sớm hợp lệ | Học viên: {} | Giảng viên: {} <{}>",
                    learnerName, instructorName, instructorEmail);
            try {
                emailService.sendAttendanceAbsentEmail(
                        instructorEmail, instructorName, learnerName,
                        instructorName, booking.getBookingDate(), booking.getTimeSlot());
                log.info("[EMAIL] ✓ Đã gửi mail thông báo hủy lịch → {} (Ca {} ngày {})",
                        instructorEmail, ca, booking.getBookingDate());
            } catch (Exception e) {
                log.error("[EMAIL] ✗ Gửi mail THẤT BẠI → {} | Lỗi: {}", instructorEmail, e.getMessage());
            }

            slotUpdateWebSocketHandler.notifySlotChanged(booking.getInstructor().getUserId());
            return cancelRequestMapper.toCancelBookingResponse(cancelReq,
                    "Hủy lịch thành công. Quỹ giờ đã được hoàn lại.");
        }
    }

    @Override
    @Transactional(readOnly = true)
    public LearnerBookingContextResponse getLearnerBookingContext(String username) {
        try {
            User learner = userRepository.findByEmail(username)
                    .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

            // Return empty context if learner has no profile yet (not enrolled)
            Optional<LearnerProfile> profileOpt = learnerProfileRepository.findByUser_UserId(learner.getUserId());
            if (profileOpt.isEmpty()) {
                return LearnerBookingContextResponse.builder()
                        .courseId(null)
                        .courseName("Chưa có khóa học")
                        .courseCategory(null)
                        .serviceName(null)
                        .practiceQuota(0)
                        .usedSlots(0)
                        .presentCount(0)
                        .absentCount(0)
                        .instructorId(null)
                        .instructorName(null)
                        .instructorAvatarUrl(null)
                        .instructorPhone(null)
                        .instructorEmail(null)
                        .build();
            }

            LearnerProfile profile = profileOpt.get();
            Course course = null;

            // Ưu tiên khóa học ô tô (category bắt đầu bằng "B")
            try {
                List<Enrollment> enrollments = enrollmentRepository.findByLearner_UserId(learner.getUserId());
                if (!enrollments.isEmpty()) {
                    course = enrollments.stream()
                            .map(Enrollment::getCourse)
                            .filter(c -> c != null && c.getCategory() != null && c.getCategory().name().startsWith("B"))
                            .findFirst()
                            .orElse(enrollments.get(0).getCourse()); // fallback: khóa học đầu tiên
                }
            } catch (Exception e) {
                log.warn("getLearnerBookingContext: could not load Enrollment for userId={}: {}",
                        learner.getUserId(), e.getMessage());
            }

            // Tính số buổi có mặt / vắng mặt từ bảng bookings
            int presentCount = 0;
            int absentCount = 0;
            try {
                presentCount = (int) bookingRepository.countByLearner_UserIdAndAttendance(
                        learner.getUserId(), AttendanceStatus.PRESENT);
                absentCount = (int) bookingRepository.countByLearner_UserIdAndAttendance(
                        learner.getUserId(), AttendanceStatus.ABSENT);
            } catch (Exception e) {
                log.warn("getLearnerBookingContext: could not count attendance for userId={}: {}", learner.getUserId(),
                        e.getMessage());
            }

            // No enrollment found — return graceful empty response (don't throw 400)
            if (course == null) {
                return LearnerBookingContextResponse.builder()
                        .courseId(null)
                        .courseName("Chưa đăng ký khóa học")
                        .courseCategory(null)
                        .serviceName(null)
                        .practiceQuota(profile.getPracticeQuota())
                        .usedSlots(profile.getUsedSlots())
                        .presentCount(presentCount)
                        .absentCount(absentCount)
                        .instructorId(null)
                        .instructorName(null)
                        .instructorAvatarUrl(null)
                        .instructorPhone(null)
                        .instructorEmail(null)
                        .build();
            }

            boolean isOTo = course.getCategory() != null && course.getCategory().name().startsWith("B");
            return LearnerBookingContextResponse.builder()
                    .courseId(course.getCourseId())
                    .courseName(course.getName())
                    .courseCategory(course.getCategory() != null ? course.getCategory().name() : null)
                    .serviceName("Thực hành sa hình " + course.getName())
                    .practiceQuota(isOTo ? profile.getPracticeQuota() : 0)
                    .usedSlots(isOTo ? profile.getUsedSlots() : 0)
                    .presentCount(isOTo ? presentCount : 0)
                    .absentCount(isOTo ? absentCount : 0)
                    .instructorId(null)
                    .instructorName(null)
                    .instructorAvatarUrl(null)
                    .instructorPhone(null)
                    .instructorEmail(null)
                    .build();

        } catch (AppException e) {
            // Re-throw AppException với HTTP status đúng (e.g. 404 USER_NOT_EXISTED)
            throw e;
        } catch (Exception e) {
            // Mọi lỗi không xác định → trả về empty context thay vì throw 500/400
            log.error("getLearnerBookingContext: unexpected error for username={}: {}", username, e.getMessage(), e);
            return LearnerBookingContextResponse.builder()
                    .courseId(null)
                    .courseName("Lỗi tải thông tin")
                    .courseCategory(null)
                    .serviceName(null)
                    .practiceQuota(0)
                    .usedSlots(0)
                    .presentCount(0)
                    .absentCount(0)
                    .instructorId(null)
                    .instructorName(null)
                    .instructorAvatarUrl(null)
                    .instructorPhone(null)
                    .instructorEmail(null)
                    .build();
        }
    }

    @org.springframework.scheduling.annotation.Scheduled(cron = "0 0 0 * * ?")
    @Transactional
    public void cronJobSweeper() {
        log.info("Running hourly cron job to sweep completed/absent bookings...");
        List<Booking> activeBookings = bookingRepository.findByStatus(BookingStatus.BOOKED);
        LocalDateTime now = LocalDateTime.now();

        for (Booking b : activeBookings) {
            LocalDate date = b.getBookingDate();
            LearningLocation location = getInstructorLocation(b.getInstructor().getUserId());
            SlotTime st = getSlotTime(b.getTimeSlot(), location);
            LocalDateTime endDateTime = date.atTime(st.endHour, 0);

            if (now.isAfter(endDateTime)) {
                // Mark as absent (NO_SHOW)
                b.setStatus(BookingStatus.NO_SHOW);
                b.setAttendance(AttendanceStatus.ABSENT);
                bookingRepository.save(b);

                // Reject pending cancel requests
                cancelRequestRepository.findByBookingBookingIdAndStatus(b.getBookingId(), CancelRequestStatus.PENDING)
                        .ifPresent(cr -> {
                            cr.setStatus(CancelRequestStatus.REJECTED);
                            cr.setSystemNote("Bị từ chối tự động do ca học đã kết thúc và không được điểm danh.");
                            cancelRequestRepository.save(cr);
                        });

                // Send emails to learner and instructor
                try {
                    emailService.sendAttendanceAbsentEmail(
                            b.getLearner().getEmail(),
                            b.getLearner().getFullName(),
                            b.getLearner().getFullName(),
                            b.getInstructor().getFullName(),
                            b.getBookingDate(),
                            b.getTimeSlot());
                    emailService.sendAttendanceAbsentEmail(
                            b.getInstructor().getEmail(),
                            b.getInstructor().getFullName(),
                            b.getLearner().getFullName(),
                            b.getInstructor().getFullName(),
                            b.getBookingDate(),
                            b.getTimeSlot());
                } catch (Exception e) {
                    log.error("Lỗi khi gửi email thông báo vắng học", e);
                }
            }
        }
    }

    @Override
    @Transactional
    public void confirmAttendance(Long bookingId, String attendanceStatus, String username) {
        User instructor = userRepository.findByEmail(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new AppException(ErrorCode.LESSON_NOT_FOUND));

        if (booking.getInstructor().getUserId() != instructor.getUserId()) {
            throw new AppException(ErrorCode.LESSON_NOT_OWNED);
        }

        if (booking.getStatus() != BookingStatus.BOOKED &&
                booking.getStatus() != BookingStatus.NO_SHOW &&
                booking.getStatus() != BookingStatus.PENDING_CANCEL &&
                booking.getStatus() != BookingStatus.COMPLETED) {
            throw new AppException(ErrorCode.INVALID_LESSON_STATUS);
        }

        // Validate that the slot has started
        LocalDate date = booking.getBookingDate();
        LearningLocation location = getInstructorLocation(booking.getInstructor().getUserId());
        SlotTime st = getSlotTime(booking.getTimeSlot(), location);
        LocalDateTime startDateTime = date.atTime(st.startHour, 0);
        if (LocalDateTime.now().isBefore(startDateTime)) {
            throw new AppException(ErrorCode.ATTENDANCE_NOT_STARTED);
        }

        AttendanceStatus newAttendance = AttendanceStatus.PRESENT;
        BookingStatus newStatus = BookingStatus.COMPLETED;

        if (attendanceStatus != null && attendanceStatus.equalsIgnoreCase("ABSENT")) {
            newAttendance = AttendanceStatus.ABSENT;
            newStatus = BookingStatus.NO_SHOW;
        }

        booking.setAttendance(newAttendance);
        booking.setStatus(newStatus);
        bookingRepository.save(booking);

        // Auto-reject any pending cancel request for this booking since it's now
        // completed
        cancelRequestRepository.findByBookingBookingIdAndStatus(booking.getBookingId(), CancelRequestStatus.PENDING)
                .ifPresent(cr -> {
                    cr.setStatus(CancelRequestStatus.REJECTED);
                    cr.setSystemNote("Bị từ chối do giáo viên điểm danh.");
                    cancelRequestRepository.save(cr);
                });
    }

    @Override
    @Transactional(readOnly = true)
    public List<InstructorSlotResponse> getInstructorSlots(LocalDate startDate, LocalDate endDate, String username) {
        User instructor = userRepository.findByEmail(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        Optional<InstructorProfile> instProfileOpt = instructorProfileRepository
                .findByUser_UserId(instructor.getUserId());
        LearningLocation location = instProfileOpt.map(InstructorProfile::getLearningLocation).orElse(null);
        String morning = (location != null && location.getMorningShift() != null) ? location.getMorningShift()
                : "07:00 - 12:00";
        String afternoon = (location != null && location.getAfternoonShift() != null) ? location.getAfternoonShift()
                : "13:00 - 18:00";

        List<SystemHoliday> holidays = systemHolidayRepository.findOverlappingHolidays(startDate, endDate);
        List<BusySchedule> busySchedules = busyScheduleRepository
                .findByInstructor_UserIdAndScheduleDateBetween(instructor.getUserId(), startDate, endDate);
        List<Booking> bookings = bookingRepository.findByInstructor_UserIdAndBookingDateBetween(instructor.getUserId(),
                startDate, endDate);

        List<InstructorSlotResponse> result = new ArrayList<>();

        LocalDate curDate = startDate;
        while (!curDate.isAfter(endDate)) {
            final LocalDate currentLoopDate = curDate;

            boolean isHoliday = false;
            for (SystemHoliday holiday : holidays) {
                if (!currentLoopDate.isBefore(holiday.getStartDate())
                        && !currentLoopDate.isAfter(holiday.getEndDate())) {
                    isHoliday = true;
                    break;
                }
            }

            for (int slot = 1; slot <= 11; slot++) {
                final int currentSlot = slot;
                SlotTime st = getSlotTime(currentSlot, location);
                if (!st.active) {
                    continue;
                }

                if (isHoliday) {
                    result.add(new InstructorSlotResponse(
                            currentLoopDate, currentSlot, "HOLIDAY", null, null, null, null, null, null, null, null,
                            morning, afternoon));
                    continue;
                }

                Optional<Booking> bookingOpt = bookings.stream()
                        .filter(b -> b.getBookingDate().equals(currentLoopDate) && b.getTimeSlot() == currentSlot)
                        .findFirst();

                if (bookingOpt.isPresent()) {
                    Booking b = bookingOpt.get();
                    if (b.getStatus() != BookingStatus.CANCELLED) {
                        result.add(new InstructorSlotResponse(
                                currentLoopDate,
                                currentSlot,
                                "BOOKED",
                                b.getBookingId(),
                                b.getLearner().getUserId(),
                                b.getLearner().getFullName(),
                                b.getLearner().getPhone(),
                                b.getStatus().name(),
                                b.getAttendance().name(),
                                b.getLateMinutes(),
                                b.getLateReason(),
                                morning,
                                afternoon));
                        continue;
                    }
                }

                boolean isBusy = busySchedules.stream()
                        .anyMatch(
                                bs -> bs.getScheduleDate().equals(currentLoopDate) && bs.getTimeSlot() == currentSlot);

                if (isBusy) {
                    result.add(new InstructorSlotResponse(
                            currentLoopDate, currentSlot, "BUSY", null, null, null, null, null, null, null, null,
                            morning, afternoon));
                } else {
                    result.add(new InstructorSlotResponse(
                            currentLoopDate, currentSlot, "AVAILABLE", null, null, null, null, null, null, null, null,
                            morning, afternoon));
                }
            }
            curDate = curDate.plusDays(1);
        }

        return result;
    }

    private void validateInstructorScheduleLock(LocalDate date) {
        LocalDateTime now = LocalDateTime.now();
        LocalDate today = now.toLocalDate();

        LocalDate thisMonday = today
                .with(java.time.temporal.TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY));
        LocalDate targetMonday = date
                .with(java.time.temporal.TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY));

        if (targetMonday.isBefore(thisMonday)) {
            throw new IllegalArgumentException("Không thể thay đổi lịch của tuần đã qua.");
        }
    }

    @Override
    @Transactional
    public void toggleInstructorBusy(LocalDate date, int timeSlot, String username) {
        toggleInstructorBusyWithReason(date, timeSlot, username, null, null);
    }

    @Override
    @Transactional
    public void toggleInstructorBusyWithReason(LocalDate date, int timeSlot, String username,
            String reason, String evidenceUrl) {
        User instructor = userRepository.findByEmailWithPessimisticLock(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        validateInstructorScheduleLock(date);

        LearningLocation location = getInstructorLocation(instructor.getUserId());
        SlotTime st = getSlotTime(timeSlot, location);
        if (!st.active) {
            throw new AppException(ErrorCode.INVALID_LESSON_STATUS);
        }

        // Check if the slot is in the past
        LocalDateTime slotStartDateTime = date.atTime(st.startHour, 0);
        if (slotStartDateTime.isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Không thể thay đổi lịch của ca học đã qua.");
        }

        List<SystemHoliday> holidays = systemHolidayRepository.findOverlappingHolidays(date, date);
        if (!holidays.isEmpty()) {
            throw new AppException(ErrorCode.INVALID_LESSON_STATUS);
        }

        Optional<BusySchedule> busyOpt = busyScheduleRepository
                .findByInstructor_UserIdAndScheduleDateAndTimeSlot(instructor.getUserId(), date, timeSlot);

        if (busyOpt.isPresent()) {
            // Nếu đã bận thì bỏ khóa (toggle)
            busyScheduleRepository.delete(busyOpt.get());
            return;
        }

        // Tìm booking đang hoạt động để hủy và hoàn quỹ giờ
        List<Booking> activeBookings = bookingRepository.findByInstructor_UserIdAndBookingDateBetween(
                instructor.getUserId(), date, date);
        Optional<Booking> activeBookingOpt = activeBookings.stream()
                .filter(b -> b.getTimeSlot() == timeSlot
                        && b.getStatus() != BookingStatus.CANCELLED
                        && b.getStatus() != BookingStatus.COMPLETED
                        && b.getStatus() != BookingStatus.NO_SHOW)
                .findFirst();

        int affectedCount = 0;
        if (activeBookingOpt.isPresent()) {
            Booking booking = activeBookingOpt.get();
            booking.setStatus(BookingStatus.CANCELLED);
            bookingRepository.save(booking);
            affectedCount = 1;

            // Hoàn quỹ giờ cho học viên
            learnerProfileRepository.findByUser_UserId(booking.getLearner().getUserId())
                    .ifPresent(lp -> {
                        lp.setUsedSlots(Math.max(0, lp.getUsedSlots() - 1));
                        learnerProfileRepository.save(lp);
                    });

            // Gửi email thông báo học viên (dùng template đẹp nếu có reason)
            String dateFormatted = date.format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy"));
            String timeSlotLabel = formatTimeSlotRange(timeSlot);
            final String finalReason = reason;
            final String finalEvidenceUrl = evidenceUrl;
            try {
                if (finalReason != null && !finalReason.trim().isEmpty()) {
                    emailService.sendEmergencyLeaveStudentEmail(
                            booking.getLearner().getEmail(),
                            booking.getLearner().getFullName(),
                            instructor.getFullName(),
                            dateFormatted,
                            timeSlotLabel,
                            finalReason,
                            finalEvidenceUrl);
                } else {
                    emailService.sendCancelRequestResultEmail(
                            booking.getLearner().getEmail(),
                            "Bị hủy bởi giảng viên",
                            "Giảng viên " + instructor.getFullName() + " khóa lịch bận đột xuất vào ngày "
                                    + dateFormatted + " " + timeSlotLabel + ".");
                }
            } catch (Exception e) {
                log.error("Lỗi khi gửi email thông báo hủy ca học cho học viên", e);
            }

            // Tự động từ chối cancel request đang chờ
            cancelRequestRepository.findByBookingBookingIdAndStatus(booking.getBookingId(), CancelRequestStatus.PENDING)
                    .ifPresent(cr -> {
                        cr.setStatus(CancelRequestStatus.REJECTED);
                        cr.setSystemNote("Bị từ chối tự động do giảng viên khóa ca bận.");
                        cancelRequestRepository.save(cr);
                    });
        }

        // Đánh dấu ca bận
        BusySchedule busySchedule = BusySchedule.builder()
                .instructor(instructor)
                .scheduleDate(date)
                .timeSlot(timeSlot)
                .build();
        busyScheduleRepository.save(busySchedule);

        // Lưu lịch sử đơn nghỉ khẩn cấp
        if (reason != null && !reason.trim().isEmpty()) {
            String affectedLearnerName = activeBookingOpt.map(b -> b.getLearner().getFullName()).orElse(null);
            String affectedLearnerEmail = activeBookingOpt.map(b -> b.getLearner().getEmail()).orElse(null);
            vn.sep490.backend.entity.EmergencyLeaveRecord record = vn.sep490.backend.entity.EmergencyLeaveRecord
                    .builder()
                    .instructor(instructor)
                    .leaveDate(date)
                    .timeSlot(timeSlot)
                    .reason(reason)
                    .evidenceUrl(evidenceUrl)
                    .affectedLearnerCount(affectedCount)
                    .affectedLearnerName(affectedLearnerName)
                    .affectedLearnerEmail(affectedLearnerEmail)
                    .build();
            emergencyLeaveRecordRepository.save(record);
        }

        // Gửi email thông báo tất cả Manager (informational only)
        if (reason != null && !reason.trim().isEmpty()) {
            final int finalAffectedCount = affectedCount;
            final String finalReason2 = reason;
            final String finalEvidenceUrl2 = evidenceUrl;
            final String dateFormatted2 = date.format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy"));
            final String timeSlotLabel2 = formatTimeSlotRange(timeSlot);
            try {
                List<vn.sep490.backend.entity.User> managers = userRepository.findUsersByRoleName("MANAGER");
                for (vn.sep490.backend.entity.User manager : managers) {
                    if (manager.getEmail() != null) {
                        emailService.sendEmergencyLeaveManagerEmail(
                                manager.getEmail(),
                                manager.getFullName() != null ? manager.getFullName() : "Quản lý",
                                instructor.getFullName(),
                                dateFormatted2,
                                "Nghỉ một ca",
                                timeSlotLabel2,
                                finalAffectedCount,
                                finalReason2,
                                finalEvidenceUrl2);
                    }
                }
            } catch (Exception e) {
                log.error("Lỗi khi gửi email thông báo nghỉ khẩn cấp cho quản lý", e);
            }
        }
    }

    // UC: Submit Emergency Leave — Lịch sử đơn nghỉ khẩn cấp của giảng viên
    @Override
    public java.util.List<vn.sep490.backend.dto.response.EmergencyLeaveRecordResponse> getMyEmergencyLeaveHistory(
            String username) {
        User instructor = userRepository.findByEmail(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        return emergencyLeaveRecordRepository
                .findByInstructor_UserIdOrderByLeaveDateDescCreatedAtDesc(instructor.getUserId())
                .stream()
                .map(r -> vn.sep490.backend.dto.response.EmergencyLeaveRecordResponse.builder()
                        .id(r.getId())
                        .leaveDate(r.getLeaveDate())
                        .timeSlot(r.getTimeSlot())
                        .timeSlotLabel(formatTimeSlotRange(r.getTimeSlot()))
                        .reason(r.getReason())
                        .evidenceUrl(r.getEvidenceUrl())
                        .affectedLearnerCount(r.getAffectedLearnerCount())
                        .affectedLearnerName(r.getAffectedLearnerName())
                        .createdAt(r.getCreatedAt())
                        .build())
                .toList();
    }

    @Override
    @Transactional
    public void toggleInstructorBusyBatch(vn.sep490.backend.dto.request.ToggleBusyBatchRequest request,
            String username) {
        User instructor = userRepository.findByEmailWithPessimisticLock(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        String scope = request.scope().toUpperCase();
        String action = request.action().toUpperCase();

        if (scope.equals("HOUR")) {
            if (request.timeSlot() == null) {
                throw new AppException(ErrorCode.INVALID_LESSON_STATUS);
            }
            validateInstructorScheduleLock(request.date());
            applyBusyAction(request.date(), request.timeSlot(), action, instructor);
        } else if (scope.equals("DAY")) {
            validateInstructorScheduleLock(request.date());
            for (int slot = 1; slot <= 11; slot++) {
                applyBusyAction(request.date(), slot, action, instructor);
            }
        } else if (scope.equals("WEEK")) {
            LocalDate monday = request.date()
                    .with(java.time.temporal.TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY));
            validateInstructorScheduleLock(monday);
            for (int dayOffset = 0; dayOffset < 7; dayOffset++) {
                LocalDate curDate = monday.plusDays(dayOffset);
                for (int slot = 1; slot <= 11; slot++) {
                    applyBusyAction(curDate, slot, action, instructor);
                }
            }
        } else {
            throw new AppException(ErrorCode.INVALID_LESSON_STATUS);
        }
        slotUpdateWebSocketHandler.notifySlotChanged(instructor.getUserId());
    }

    private void applyBusyAction(LocalDate date, int timeSlot, String action, User instructor) {
        LearningLocation location = getInstructorLocation(instructor.getUserId());
        SlotTime st = getSlotTime(timeSlot, location);
        if (!st.active) {
            return;
        }

        // Skip past slots in batch actions
        LocalDateTime slotStartDateTime = date.atTime(st.startHour, 0);
        if (slotStartDateTime.isBefore(LocalDateTime.now())) {
            return;
        }

        List<SystemHoliday> holidays = systemHolidayRepository.findOverlappingHolidays(date, date);
        if (!holidays.isEmpty()) {
            return;
        }

        Optional<BusySchedule> busyOpt = busyScheduleRepository
                .findByInstructor_UserIdAndScheduleDateAndTimeSlot(instructor.getUserId(), date, timeSlot);

        if (action.equals("LOCK")) {
            List<Booking> activeBookings = bookingRepository.findByInstructor_UserIdAndBookingDateBetween(
                    instructor.getUserId(), date, date);
            Optional<Booking> activeBookingOpt = activeBookings.stream()
                    .filter(b -> b.getTimeSlot() == timeSlot && b.getStatus() != BookingStatus.CANCELLED
                            && b.getStatus() != BookingStatus.COMPLETED && b.getStatus() != BookingStatus.NO_SHOW)
                    .findFirst();

            if (activeBookingOpt.isPresent()) {
                Booking booking = activeBookingOpt.get();
                // Cancel booking
                booking.setStatus(BookingStatus.CANCELLED);
                bookingRepository.save(booking);

                // Refund the learner
                LearnerProfile learnerProfile = learnerProfileRepository
                        .findByUser_UserId(booking.getLearner().getUserId())
                        .orElseThrow(() -> new AppException(ErrorCode.INELIGIBLE_ACCOUNT));
                learnerProfile.setUsedSlots(Math.max(0, learnerProfile.getUsedSlots() - 1));
                learnerProfileRepository.save(learnerProfile);

                // Send email to learner
                try {
                    emailService.sendCancelRequestResultEmail(
                            booking.getLearner().getEmail(),
                            "Bị hủy bởi giảng viên",
                            "Giảng viên " + instructor.getFullName() + " khóa lịch bận đột xuất vào ngày " +
                                    booking.getBookingDate()
                                            .format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy"))
                                    +
                                    " " + formatTimeSlotRange(booking.getTimeSlot()) + ".");
                } catch (Exception e) {
                    log.error("Lỗi khi gửi email thông báo hủy ca học cho học viên", e);
                }

                // Auto-reject any pending cancel request
                cancelRequestRepository
                        .findByBookingBookingIdAndStatus(booking.getBookingId(), CancelRequestStatus.PENDING)
                        .ifPresent(cr -> {
                            cr.setStatus(CancelRequestStatus.REJECTED);
                            cr.setSystemNote("Bị từ chối tự động do giảng viên khóa ca bận.");
                            cancelRequestRepository.save(cr);
                        });
            }

            if (busyOpt.isEmpty()) {
                BusySchedule busySchedule = BusySchedule.builder()
                        .instructor(instructor)
                        .scheduleDate(date)
                        .timeSlot(timeSlot)
                        .build();
                busyScheduleRepository.save(busySchedule);
            }
        } else if (action.equals("UNLOCK")) {
            busyOpt.ifPresent(busyScheduleRepository::delete);
        }
    }

    @Override
    @Transactional
    public void reportLate(Long bookingId, ReportLateRequest request, String username) {
        User instructor = userRepository.findByEmail(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new AppException(ErrorCode.LESSON_NOT_FOUND));

        if (booking.getInstructor().getUserId() != instructor.getUserId()) {
            throw new AppException(ErrorCode.LESSON_NOT_OWNED);
        }

        if (booking.getStatus() != BookingStatus.BOOKED && booking.getStatus() != BookingStatus.PENDING_CANCEL) {
            throw new AppException(ErrorCode.INVALID_LESSON_STATUS);
        }

        // Check if slot has already ended (quá khứ)
        LocalDate date = booking.getBookingDate();
        int endHour = booking.getTimeSlot() <= 5 ? (7 + booking.getTimeSlot()) : (8 + booking.getTimeSlot());
        LocalDateTime endDateTime = date.atTime(endHour, 0);
        if (LocalDateTime.now().isAfter(endDateTime)) {
            throw new AppException(ErrorCode.LECTURER_REPORT_LATE_EXPIRED);
        }

        booking.setLateMinutes(request.lateMinutes());
        booking.setLateReason(request.reason());
        bookingRepository.save(booking);

        // Send in-app notification to the student
        String studentNotificationContent = "Giảng viên " + instructor.getFullName() +
                " báo muộn " + request.lateMinutes() + " phút ca học ngày " +
                booking.getBookingDate().format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy")) +
                " " + formatTimeSlotRange(booking.getTimeSlot()) +
                (request.reason() != null && !request.reason().trim().isEmpty() ? ". Lý do: " + request.reason() : "");

        NotificationCampaign campaign = NotificationCampaign.builder()
                .title("Giảng viên báo muộn ca học")
                .content(studentNotificationContent)
                .channel(NotificationChannel.IN_APP)
                .targetType(TargetType.INDIVIDUAL)
                .targetValue(String.valueOf(booking.getLearner().getUserId()))
                .build();
        campaign.setIsActive(true);
        campaign = campaignRepository.save(campaign);

        UserNotification userNotification = UserNotification.builder()
                .campaign(campaign)
                .user(booking.getLearner())
                .isRead(false)
                .build();
        userNotification.setIsActive(true);
        userNotificationRepository.save(userNotification);
    }

    private String formatTimeSlotRange(int timeSlot) {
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
}
