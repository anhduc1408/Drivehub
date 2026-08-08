// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\service\impl\LatePaymentRequestServiceImpl.java
package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.access.prepost.PreAuthorize;
import vn.sep490.backend.dto.request.LatePaymentRequestDto;
import vn.sep490.backend.dto.request.RejectLatePaymentRequestDto;
import vn.sep490.backend.dto.response.LatePaymentResponseDto;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.entity.*;
import vn.sep490.backend.enums.*;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.LatePaymentMapper;
import vn.sep490.backend.repository.*;
import vn.sep490.backend.service.LatePaymentRequestService;

import lombok.extern.slf4j.Slf4j;
import vn.sep490.backend.service.EmailService;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class LatePaymentRequestServiceImpl implements LatePaymentRequestService {

    private final UserRepository userRepository;
    private final RegistrationFeePlanRepository registrationFeePlanRepository;
    private final LatePaymentRequestRepository latePaymentRequestRepository;
    private final NotificationCampaignRepository campaignRepository;
    private final UserNotificationRepository userNotificationRepository;
    private final LatePaymentMapper latePaymentMapper;
    private final EmailService emailService;

    @Override
    @Transactional
    public LatePaymentResponseDto createRequest(LatePaymentRequestDto dto) {
        // 1. Lấy thông tin học viên đang đăng nhập
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User learner = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        // 2. Tìm kỳ hạn học phí
        RegistrationFeePlan feePlan = registrationFeePlanRepository.findById(dto.planId())
                .orElseThrow(() -> new AppException(ErrorCode.LATE_PAYMENT_PLAN_NOT_FOUND));

        // 3. Kiểm tra xem kỳ hạn này có thuộc về học viên không
        if (feePlan.getEnrollment() == null || feePlan.getEnrollment().getLearner() == null ||
                feePlan.getEnrollment().getLearner().getUserId() != learner.getUserId()) {
            throw new AppException(ErrorCode.LATE_PAYMENT_NOT_OWNED);
        }

        // 4. Kiểm tra xem kỳ hạn này đã thanh toán chưa
        if (Boolean.TRUE.equals(feePlan.getPaymented())) {
            throw new AppException(ErrorCode.LATE_PAYMENT_ALREADY_PAID);
        }

        // 5. Kiểm tra hạn thanh toán mới: phải ở tương lai, sau hạn thanh toán hiện tại và trong vòng 30 ngày kể từ hạn cũ
        LocalDate originalDueDate = feePlan.getDueDate();
        if (dto.expectedPayDate().isBefore(LocalDate.now()) || originalDueDate == null ||
                !dto.expectedPayDate().isAfter(originalDueDate) || 
                dto.expectedPayDate().isAfter(originalDueDate.plusDays(30))) {
            throw new AppException(ErrorCode.LATE_PAYMENT_DATE_INVALID);
        }

        // 6. Kiểm tra xem đã có yêu cầu gia hạn PENDING nào cho kỳ hạn này chưa
        boolean hasPendingRequest = latePaymentRequestRepository
                .existsByRegistrationFeePlan_RegistrationFeePlanIdAndStatus(dto.planId(), RequestStatus.PENDING);
        if (hasPendingRequest) {
            throw new AppException(ErrorCode.LATE_PAYMENT_REQUEST_PENDING);
        }

        // 7. Tạo và lưu LatePaymentRequest
        LatePaymentRequest latePaymentRequest = LatePaymentRequest.builder()
                .learner(learner)
                .enrollment(feePlan.getEnrollment())
                .registrationFeePlan(feePlan)
                .expectedPayDate(dto.expectedPayDate())
                .reason(dto.reason())
                .status(RequestStatus.PENDING)
                .build();
        latePaymentRequest.setIsActive(true);
        latePaymentRequest = latePaymentRequestRepository.save(latePaymentRequest);

        // 8. Tạo thông báo in-app gửi cho Managers
        String managerNotificationContent = "Học viên " + learner.getFullName() + 
                " vừa gửi yêu cầu gia hạn học phí cho khoản " + feePlan.getName();
        
        NotificationCampaign campaign = NotificationCampaign.builder()
                .title("Yêu cầu gia hạn học phí mới")
                .content(managerNotificationContent)
                .channel(NotificationChannel.IN_APP)
                .targetType(TargetType.ROLE)
                .targetValue("MANAGER")
                .build();
        campaign.setIsActive(true);
        campaign = campaignRepository.save(campaign);

        // Lấy toàn bộ Managers hoạt động
        List<User> activeManagers = userRepository.findAll().stream()
                .filter(u -> Boolean.TRUE.equals(u.getIsActive()))
                .filter(u -> u.getRoles() != null && u.getRoles().stream()
                        .anyMatch(r -> r.getName().equalsIgnoreCase("MANAGER")))
                .toList();

        List<UserNotification> userNotifications = new ArrayList<>();
        for (User manager : activeManagers) {
            UserNotification userNotification = UserNotification.builder()
                    .campaign(campaign)
                    .user(manager)
                    .isRead(false)
                    .build();
            userNotification.setIsActive(true);
            userNotifications.add(userNotification);
        }
        userNotificationRepository.saveAll(userNotifications);

        return latePaymentMapper.toLatePaymentResponseDto(latePaymentRequest);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<LatePaymentResponseDto> getMyRequests(Pageable pageable) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User learner = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        Page<LatePaymentRequest> page = latePaymentRequestRepository
                .findByLearner_UserIdOrderByCreatedAtDesc(learner.getUserId(), pageable);

        PageResponse<LatePaymentResponseDto> response = new PageResponse<>();
        response.setPageNumber(page.getNumber() + 1);
        response.setPageSize(page.getSize());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setData(page.getContent().stream()
                .map(latePaymentMapper::toLatePaymentResponseDto)
                .collect(Collectors.toList()));
        
        return response;
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('MANAGER')")
    public PageResponse<LatePaymentResponseDto> getAllRequests(Pageable pageable) {
        Page<LatePaymentRequest> page = latePaymentRequestRepository.findAllByOrderByCreatedAtDesc(pageable);
        
        PageResponse<LatePaymentResponseDto> response = new PageResponse<>();
        response.setPageNumber(page.getNumber() + 1);
        response.setPageSize(page.getSize());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setData(page.getContent().stream()
                .map(latePaymentMapper::toLatePaymentResponseDto)
                .collect(Collectors.toList()));
        
        return response;
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('MANAGER')")
    public LatePaymentResponseDto approveRequest(Long id) {
        LatePaymentRequest request = latePaymentRequestRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.LATE_PAYMENT_REQUEST_NOT_FOUND));

        if (request.getStatus() != RequestStatus.PENDING) {
            throw new AppException(ErrorCode.LATE_PAYMENT_REQUEST_NOT_PENDING);
        }

        request.setStatus(RequestStatus.APPROVED);
        
        RegistrationFeePlan feePlan = request.getRegistrationFeePlan();
        if (feePlan != null) {
            feePlan.setDueDate(request.getExpectedPayDate());
            registrationFeePlanRepository.save(feePlan);
        }

        LatePaymentRequest saved = latePaymentRequestRepository.save(request);

        // Send Email Notification asynchronously to learner
        if (saved.getLearner() != null && saved.getLearner().getEmail() != null) {
            try {
                emailService.sendLatePaymentApprovalEmail(
                        saved.getLearner().getEmail(),
                        saved.getLearner().getFullName() != null ? saved.getLearner().getFullName() : saved.getLearner().getEmail(),
                        saved.getRegistrationFeePlan() != null ? saved.getRegistrationFeePlan().getName() : "Khoản học phí",
                        saved.getExpectedPayDate()
                );
                log.info("Sent Late Payment Request Approval email to learner: {}", saved.getLearner().getEmail());
            } catch (Exception e) {
                log.error("Failed to send Late Payment Request Approval email to learner", e);
            }
        }

        return latePaymentMapper.toLatePaymentResponseDto(saved);
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('MANAGER')")
    public LatePaymentResponseDto rejectRequest(Long id, RejectLatePaymentRequestDto dto) {
        LatePaymentRequest request = latePaymentRequestRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.LATE_PAYMENT_REQUEST_NOT_FOUND));

        if (request.getStatus() != RequestStatus.PENDING) {
            throw new AppException(ErrorCode.LATE_PAYMENT_REQUEST_NOT_PENDING);
        }

        request.setStatus(RequestStatus.REJECTED);
        request.setRejectReason(dto.rejectReason());

        LatePaymentRequest saved = latePaymentRequestRepository.save(request);

        // Send Email Notification asynchronously to learner
        if (saved.getLearner() != null && saved.getLearner().getEmail() != null) {
            try {
                emailService.sendLatePaymentRejectionEmail(
                        saved.getLearner().getEmail(),
                        saved.getLearner().getFullName() != null ? saved.getLearner().getFullName() : saved.getLearner().getEmail(),
                        saved.getRegistrationFeePlan() != null ? saved.getRegistrationFeePlan().getName() : "Khoản học phí",
                        dto.rejectReason()
                );
                log.info("Sent Late Payment Request Rejection email to learner: {}", saved.getLearner().getEmail());
            } catch (Exception e) {
                log.error("Failed to send Late Payment Request Rejection email to learner", e);
            }
        }

        return latePaymentMapper.toLatePaymentResponseDto(saved);
    }
}
