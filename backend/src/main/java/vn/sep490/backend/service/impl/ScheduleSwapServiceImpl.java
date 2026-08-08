// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\service\impl\ScheduleSwapServiceImpl.java
package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.ScheduleSwapRequestDto;
import vn.sep490.backend.dto.response.ScheduleSwapResponseDto;
import vn.sep490.backend.entity.NotificationCampaign;
import vn.sep490.backend.entity.ScheduleSwapRequest;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.entity.UserNotification;
import vn.sep490.backend.enums.NotificationChannel;
import vn.sep490.backend.enums.RequestStatus;
import vn.sep490.backend.enums.SwapType;
import vn.sep490.backend.entity.*;
import vn.sep490.backend.enums.*;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.ScheduleSwapMapper;
import vn.sep490.backend.repository.*;
import vn.sep490.backend.service.ScheduleSwapService;
import vn.sep490.backend.service.EmailService;

import java.time.LocalDate;
import java.util.Optional;

import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class ScheduleSwapServiceImpl implements ScheduleSwapService {

    private final ScheduleSwapRepository scheduleSwapRepository;
    private final UserRepository userRepository;
    private final NotificationCampaignRepository campaignRepository;
    private final UserNotificationRepository userNotificationRepository;
    private final ScheduleSwapMapper scheduleSwapMapper;
    private final BookingRepository bookingRepository;
    private final BusyScheduleRepository busyScheduleRepository;
    private final LearnerProfileRepository learnerProfileRepository;
    private final CancelRequestRepository cancelRequestRepository;
    private final EmailService emailService;

    @Override
    public ScheduleSwapResponseDto createSwapRequest(ScheduleSwapRequestDto request, String username) {
        log.info("Giảng viên {} gửi yêu cầu đổi lịch cho giảng viên ID: {}", username, request.receiverId());

        User sender = userRepository.findByEmail(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        User receiver = userRepository.findById(request.receiverId())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        // 1. Kiểm tra không được tự đổi với chính mình
        if (sender.getUserId() == receiver.getUserId()) {
            throw new AppException(ErrorCode.CANNOT_SWAP_WITH_SELF);
        }

        // 2. Kiểm tra người nhận phải có vai trò INSTRUCTOR
        boolean isReceiverInstructor = receiver.getRoles().stream()
                .anyMatch(role -> role.getName().equals("INSTRUCTOR"));
        if (!isReceiverInstructor) {
            throw new AppException(ErrorCode.RECEIVER_NOT_INSTRUCTOR);
        }

        // 3. Phân tích swapType
        SwapType type;
        try {
            type = SwapType.valueOf(request.swapType().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new AppException(ErrorCode.INVALID_SWAP_TYPE);
        }

        // 4. Nếu là đổi theo ca (SLOT) thì bắt buộc có timeSlot
        if (type == SwapType.SLOT && request.timeSlot() == null) {
            throw new AppException(ErrorCode.INVALID_KEY);
        }

        Integer slot = type == SwapType.SLOT ? request.timeSlot() : null;

        // 5. Kiểm tra trùng lặp yêu cầu đang chờ (PENDING) trùng thời gian
        boolean exists = scheduleSwapRepository.existsPendingRequest(
                sender.getUserId(),
                type,
                request.targetDate(),
                slot,
                RequestStatus.PENDING
        );
        if (exists) {
            throw new AppException(ErrorCode.SWAP_REQUEST_EXISTS);
        }

        // 6. Tạo entity ScheduleSwapRequest
        ScheduleSwapRequest swapRequest = ScheduleSwapRequest.builder()
                .sender(sender)
                .receiver(receiver)
                .swapType(type)
                .targetDate(request.targetDate())
                .timeSlot(slot)
                .note(request.note())
                .status(RequestStatus.PENDING)
                .build();

        swapRequest.setIsActive(true);
        swapRequest = scheduleSwapRepository.save(swapRequest);

        // 7. Gửi thông báo cho giảng viên nhận yêu cầu
        String swapTypeLabel = "";
        switch (type) {
            case SLOT -> swapTypeLabel = "ca học " + request.timeSlot();
            case DAY -> swapTypeLabel = "ngày học";
            case WEEK -> swapTypeLabel = "tuần học";
        }

        String senderName = sender.getFullName() != null ? sender.getFullName() : sender.getEmail();
        String formattedDate = request.targetDate().format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));
        String notificationContent = "Giảng viên " + senderName + " gửi yêu cầu đổi lịch dạy (" +
                swapTypeLabel + " ngày " + formattedDate + ") cho bạn." +
                (request.note() != null && !request.note().trim().isEmpty() ? " Ghi chú: " + request.note() : "");

        NotificationCampaign campaign = NotificationCampaign.builder()
                .title("Yêu cầu đổi lịch dạy")
                .content(notificationContent)
                .channel(NotificationChannel.IN_APP)
                .targetType(TargetType.INDIVIDUAL)
                .targetValue(String.valueOf(receiver.getUserId()))
                .build();
        campaign.setIsActive(true);
        campaign = campaignRepository.save(campaign);

        UserNotification userNotification = UserNotification.builder()
                .campaign(campaign)
                .user(receiver)
                .isRead(false)
                .build();
        userNotification.setIsActive(true);
        userNotificationRepository.save(userNotification);

        // Gửi email cho giảng viên nhận yêu cầu đổi lịch
        try {
            String swapTypeLabelMail = switch (type) {
                case SLOT -> "Theo ca (Ca " + request.timeSlot() + ")";
                case DAY -> "Theo ngày";
                case WEEK -> "Theo tuần";
            };
            emailService.sendScheduleSwapRequestEmail(
                    receiver.getEmail(),
                    receiver.getFullName() != null ? receiver.getFullName() : receiver.getEmail(),
                    senderName,
                    swapTypeLabelMail,
                    request.targetDate(),
                    slot,
                    request.note()
            );
        } catch (Exception e) {
            log.error("Lỗi khi gửi email thông báo yêu cầu đổi lịch cho giảng viên nhận", e);
        }

        log.info("Tạo yêu cầu đổi lịch ID: {} thành công và gửi thông báo", swapRequest.getSwapRequestId());

        return scheduleSwapMapper.toResponseDto(swapRequest);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ScheduleSwapResponseDto> getPendingRequests(String username) {
        log.info("Lấy danh sách yêu cầu đổi lịch đang chờ xử lý của: {}", username);

        User currentUser = userRepository.findByEmail(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        List<ScheduleSwapRequest> requests = scheduleSwapRepository
                .findBySenderUserIdOrReceiverUserIdOrderByCreatedAtDesc(currentUser.getUserId(), currentUser.getUserId());

        return requests.stream()
                .filter(r -> r.getStatus() == RequestStatus.PENDING)
                .map(scheduleSwapMapper::toResponseDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void approveSwapRequest(Long requestId, String username) {
        User currentUser = userRepository.findByEmail(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        ScheduleSwapRequest swapRequest = scheduleSwapRepository.findById(requestId)
                .orElseThrow(() -> new AppException(ErrorCode.LESSON_NOT_FOUND));

        if (swapRequest.getReceiver().getUserId() != currentUser.getUserId()) {
            throw new AppException(ErrorCode.LESSON_NOT_OWNED);
        }

        if (swapRequest.getStatus() != RequestStatus.PENDING) {
            throw new AppException(ErrorCode.INVALID_LESSON_STATUS);
        }

        swapRequest.setStatus(RequestStatus.APPROVED);
        scheduleSwapRepository.save(swapRequest);

        User sender = swapRequest.getSender();
        User receiver = swapRequest.getReceiver();
        SwapType type = swapRequest.getSwapType();

        if (type == SwapType.SLOT) {
            executeSlotSwap(swapRequest.getTargetDate(), swapRequest.getTimeSlot(), sender, receiver);
        } else if (type == SwapType.DAY) {
            for (int slot = 1; slot <= 11; slot++) {
                executeSlotSwap(swapRequest.getTargetDate(), slot, sender, receiver);
            }
        } else if (type == SwapType.WEEK) {
            LocalDate monday = swapRequest.getTargetDate()
                    .with(java.time.temporal.TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY));
            for (int dayOffset = 0; dayOffset < 7; dayOffset++) {
                LocalDate curDate = monday.plusDays(dayOffset);
                for (int slot = 1; slot <= 11; slot++) {
                    executeSlotSwap(curDate, slot, sender, receiver);
                }
            }
        }

        // Notify the sender that it was approved
        String notificationContent = "Yêu cầu đổi lịch dạy của bạn đã được đồng ý bởi " + currentUser.getFullName();
        NotificationCampaign campaign = NotificationCampaign.builder()
                .title("Yêu cầu đổi lịch được phê duyệt")
                .content(notificationContent)
                .channel(NotificationChannel.IN_APP)
                .targetType(TargetType.INDIVIDUAL)
                .targetValue(String.valueOf(sender.getUserId()))
                .build();
        campaign.setIsActive(true);
        campaign = campaignRepository.save(campaign);

        UserNotification userNotification = UserNotification.builder()
                .campaign(campaign)
                .user(sender)
                .isRead(false)
                .build();
        userNotification.setIsActive(true);
        userNotificationRepository.save(userNotification);

        // Gửi email cho giảng viên gửi yêu cầu thông báo đã đồng ý
        try {
            String swapTypeLabelMail = switch (type) {
                case SLOT -> "Theo ca (Ca " + swapRequest.getTimeSlot() + ")";
                case DAY -> "Theo ngày";
                case WEEK -> "Theo tuần";
            };
            emailService.sendScheduleSwapApprovalEmail(
                    sender.getEmail(),
                    sender.getFullName() != null ? sender.getFullName() : sender.getEmail(),
                    receiver.getFullName() != null ? receiver.getFullName() : receiver.getEmail(),
                    swapTypeLabelMail,
                    swapRequest.getTargetDate(),
                    swapRequest.getTimeSlot()
            );
        } catch (Exception e) {
            log.error("Lỗi khi gửi email thông báo phê duyệt đổi lịch cho người gửi", e);
        }
    }

    private Optional<Booking> getActiveBooking(Integer instructorId, LocalDate date, int timeSlot) {
        return bookingRepository.findByInstructor_UserIdAndBookingDateBetween(instructorId, date, date)
                .stream()
                .filter(b -> b.getTimeSlot() == timeSlot 
                        && b.getStatus() != BookingStatus.CANCELLED 
                        && b.getStatus() != BookingStatus.COMPLETED 
                        && b.getStatus() != BookingStatus.NO_SHOW)
                .findFirst();
    }

    private void executeSlotSwap(LocalDate date, int slotNum, User sender, User receiver) {
        Optional<Booking> bookingAOpt = getActiveBooking(sender.getUserId(), date, slotNum);
        Optional<Booking> bookingBOpt = getActiveBooking(receiver.getUserId(), date, slotNum);

        Optional<BusySchedule> busyAOpt = busyScheduleRepository
                .findByInstructor_UserIdAndScheduleDateAndTimeSlot(sender.getUserId(), date, slotNum);
        Optional<BusySchedule> busyBOpt = busyScheduleRepository
                .findByInstructor_UserIdAndScheduleDateAndTimeSlot(receiver.getUserId(), date, slotNum);

        // Swap Bookings
        if (bookingAOpt.isPresent()) {
            Booking bookingA = bookingAOpt.get();
            bookingA.setInstructor(receiver);
            bookingRepository.save(bookingA);

            try {
                emailService.sendScheduleSwapNotificationEmail(
                        bookingA.getLearner().getEmail(),
                        bookingA.getLearner().getFullName(),
                        bookingA.getLearner().getFullName(),
                        sender.getFullName(),
                        receiver.getFullName(),
                        date,
                        slotNum
                );
            } catch (Exception e) {
                log.error("Lỗi khi gửi email thông báo đổi lịch cho học viên", e);
            }

            try {
                emailService.sendScheduleSwapNotificationEmail(
                        receiver.getEmail(),
                        receiver.getFullName(),
                        bookingA.getLearner().getFullName(),
                        sender.getFullName(),
                        receiver.getFullName(),
                        date,
                        slotNum
                );
            } catch (Exception e) {
                log.error("Lỗi khi gửi email thông báo đổi lịch cho giảng viên mới", e);
            }
        }

        if (bookingBOpt.isPresent()) {
            Booking bookingB = bookingBOpt.get();
            bookingB.setInstructor(sender);
            bookingRepository.save(bookingB);

            try {
                emailService.sendScheduleSwapNotificationEmail(
                        bookingB.getLearner().getEmail(),
                        bookingB.getLearner().getFullName(),
                        bookingB.getLearner().getFullName(),
                        receiver.getFullName(),
                        sender.getFullName(),
                        date,
                        slotNum
                );
            } catch (Exception e) {
                log.error("Lỗi khi gửi email thông báo đổi lịch cho học viên", e);
            }

            try {
                emailService.sendScheduleSwapNotificationEmail(
                        sender.getEmail(),
                        sender.getFullName(),
                        bookingB.getLearner().getFullName(),
                        receiver.getFullName(),
                        sender.getFullName(),
                        date,
                        slotNum
                );
            } catch (Exception e) {
                log.error("Lỗi khi gửi email thông báo đổi lịch cho giảng viên mới", e);
            }
        }

        // Swap Busy Schedules
        if (busyAOpt.isPresent() && busyBOpt.isPresent()) {
            BusySchedule busyA = busyAOpt.get();
            BusySchedule busyB = busyBOpt.get();
            busyA.setInstructor(receiver);
            busyB.setInstructor(sender);
            busyScheduleRepository.save(busyA);
            busyScheduleRepository.save(busyB);
        } else if (busyAOpt.isPresent()) {
            BusySchedule busyA = busyAOpt.get();
            busyA.setInstructor(receiver);
            busyScheduleRepository.save(busyA);
        } else if (busyBOpt.isPresent()) {
            BusySchedule busyB = busyBOpt.get();
            busyB.setInstructor(sender);
            busyScheduleRepository.save(busyB);
        }
    }

    @Override
    @Transactional
    public void rejectSwapRequest(Long requestId, String reason, String username) {
        User currentUser = userRepository.findByEmail(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        ScheduleSwapRequest swapRequest = scheduleSwapRepository.findById(requestId)
                .orElseThrow(() -> new AppException(ErrorCode.LESSON_NOT_FOUND));

        if (swapRequest.getReceiver().getUserId() != currentUser.getUserId()) {
            throw new AppException(ErrorCode.LESSON_NOT_OWNED);
        }

        if (swapRequest.getStatus() != RequestStatus.PENDING) {
            throw new AppException(ErrorCode.INVALID_LESSON_STATUS);
        }

        swapRequest.setStatus(RequestStatus.REJECTED);
        swapRequest.setNote(swapRequest.getNote() != null
                ? swapRequest.getNote() + " [Lý do từ chối: " + reason + "]"
                : "[Lý do từ chối: " + reason + "]");
        scheduleSwapRepository.save(swapRequest);

        // Notify the sender
        String notificationContent = "Yêu cầu đổi lịch dạy của bạn đã bị từ chối bởi " +
                currentUser.getFullName() + ". Lý do: " + reason;

        NotificationCampaign campaign = NotificationCampaign.builder()
                .title("Yêu cầu đổi lịch bị từ chối")
                .content(notificationContent)
                .channel(NotificationChannel.IN_APP)
                .targetType(TargetType.INDIVIDUAL)
                .targetValue(String.valueOf(swapRequest.getSender().getUserId()))
                .build();
        campaign.setIsActive(true);
        campaign = campaignRepository.save(campaign);

        UserNotification userNotification = UserNotification.builder()
                .campaign(campaign)
                .user(swapRequest.getSender())
                .isRead(false)
                .build();
        userNotification.setIsActive(true);
        userNotificationRepository.save(userNotification);

        // Gửi email cho giảng viên gửi yêu cầu thông báo bị từ chối
        try {
            User sender = swapRequest.getSender();
            User receiver = swapRequest.getReceiver();
            SwapType type = swapRequest.getSwapType();
            String swapTypeLabelMail = switch (type) {
                case SLOT -> "Theo ca (Ca " + swapRequest.getTimeSlot() + ")";
                case DAY -> "Theo ngày";
                case WEEK -> "Theo tuần";
            };
            emailService.sendScheduleSwapRejectionEmail(
                    sender.getEmail(),
                    sender.getFullName() != null ? sender.getFullName() : sender.getEmail(),
                    receiver.getFullName() != null ? receiver.getFullName() : receiver.getEmail(),
                    swapTypeLabelMail,
                    swapRequest.getTargetDate(),
                    swapRequest.getTimeSlot(),
                    reason
            );
        } catch (Exception e) {
            log.error("Lỗi khi gửi email thông báo từ chối đổi lịch cho người gửi", e);
        }
    }
}
