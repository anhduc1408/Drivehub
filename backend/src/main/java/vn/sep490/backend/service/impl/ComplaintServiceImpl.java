package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.ComplaintRequestDto;
import vn.sep490.backend.dto.request.ProcessComplaintRequestDto;
import vn.sep490.backend.dto.response.ComplaintResponseDto;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.entity.*;
import vn.sep490.backend.enums.*;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.ComplaintMapper;
import vn.sep490.backend.repository.*;
import vn.sep490.backend.service.ComplaintService;
import vn.sep490.backend.service.EmailService;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ComplaintServiceImpl implements ComplaintService {

    private final UserRepository userRepository;
    private final ComplaintRequestRepository complaintRequestRepository;
    private final NotificationCampaignRepository campaignRepository;
    private final UserNotificationRepository userNotificationRepository;
    private final ComplaintMapper complaintMapper;
    private final EmailService emailService;

    @Override
    @Transactional
    public ComplaintResponseDto createComplaint(ComplaintRequestDto dto) {
        // 1. Lấy thông tin người dùng đang đăng nhập
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User currentUser = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        // 2. Tạo và lưu ComplaintRequest
        ComplaintRequest complaint = ComplaintRequest.builder()
                .user(currentUser)
                .title(dto.title())
                .content(dto.content())
                .evidenceImage(dto.evidenceImage())
                .status(RequestStatus.PENDING)
                .build();
        complaint.setIsActive(true);
        complaint = complaintRequestRepository.save(complaint);

        // 3. Tạo thông báo in-app gửi cho Managers
        String notificationContent = "Người dùng " + currentUser.getFullName() +
                " vừa gửi đơn khiếu nại: " + dto.title();

        NotificationCampaign campaign = NotificationCampaign.builder()
                .title("Đơn khiếu nại mới")
                .content(notificationContent)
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

        return complaintMapper.toComplaintResponseDto(complaint);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<ComplaintResponseDto> getMyComplaints(Pageable pageable) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User currentUser = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        Page<ComplaintRequest> page = complaintRequestRepository
                .findByUser_UserIdOrderByCreatedAtDesc(currentUser.getUserId(), pageable);

        return buildPageResponse(page);
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("hasAnyRole('MANAGER', 'OWNER')")
    public PageResponse<ComplaintResponseDto> getAllComplaints(Pageable pageable, RequestStatus status) {
        Page<ComplaintRequest> page;
        if (status != null) {
            page = complaintRequestRepository.findAllByStatusOrderByCreatedAtDesc(status, pageable);
        } else {
            page = complaintRequestRepository.findAllByOrderByCreatedAtDesc(pageable);
        }

        return buildPageResponse(page);
    }

    private PageResponse<ComplaintResponseDto> buildPageResponse(Page<ComplaintRequest> page) {
        PageResponse<ComplaintResponseDto> response = new PageResponse<>();
        response.setPageNumber(page.getNumber() + 1);
        response.setPageSize(page.getSize());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setData(page.getContent().stream()
                .map(complaintMapper::toComplaintResponseDto)
                .collect(Collectors.toList()));
        return response;
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('MANAGER')")
    public ComplaintResponseDto approveComplaint(Long id, ProcessComplaintRequestDto dto) {
        log.info("Manager approving complaint request ID: {}", id);

        // 1. Get logged-in manager
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User manager = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        // 2. Find request
        ComplaintRequest complaint = complaintRequestRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.COMPLAINT_NOT_FOUND));

        // PRE-2 & BR-20: Target application currently has PENDING status
        if (complaint.getStatus() != RequestStatus.PENDING) {
            throw new AppException(ErrorCode.COMPLAINT_CONCURRENCY_CONFLICT);
        }

        // Concurrency Control (checking version)
        if (dto.version() != null && !complaint.getVersion().equals(dto.version())) {
            throw new AppException(ErrorCode.COMPLAINT_CONCURRENCY_CONFLICT);
        }

        // 3. Update status and notes
        complaint.setStatus(RequestStatus.APPROVED);
        complaint.setNotes(dto.notes());
        complaint = complaintRequestRepository.save(complaint);

        // 4. Audit Logging
        log.info("Audit Log - Manager ID: {}, Timestamp: {}, Action: {}, Request ID: {}, Notes: {}",
                manager.getUserId(), java.time.LocalDateTime.now(), "APPROVE", id, dto.notes());

        // 5. In-app notification to the submitter
        try {
            String notificationContent = "Đơn khiếu nại \"" + complaint.getTitle() + "\" của bạn đã được duyệt."
                    + (dto.notes() != null && !dto.notes().trim().isEmpty() ? " Ghi chú: " + dto.notes() : "");

            NotificationCampaign campaign = NotificationCampaign.builder()
                    .title("Kết quả xử lý khiếu nại")
                    .content(notificationContent)
                    .channel(NotificationChannel.IN_APP)
                    .targetType(TargetType.INDIVIDUAL)
                    .targetValue(String.valueOf(complaint.getUser().getUserId()))
                    .build();
            campaign.setIsActive(true);
            campaign = campaignRepository.save(campaign);

            UserNotification userNotification = UserNotification.builder()
                    .campaign(campaign)
                    .user(complaint.getUser())
                    .isRead(false)
                    .build();
            userNotification.setIsActive(true);
            userNotificationRepository.save(userNotification);
        } catch (Exception e) {
            log.error("Failed to save in-app notification for complaint submitter", e);
        }

        // 6. Email notification
        User submitter = complaint.getUser();
        if (submitter != null && submitter.getEmail() != null) {
            try {
                emailService.sendComplaintResultEmail(
                        submitter.getEmail(),
                        submitter.getFullName() != null ? submitter.getFullName() : submitter.getEmail(),
                        complaint.getTitle(),
                        "APPROVED",
                        dto.notes()
                );
            } catch (Exception e) {
                log.error("Failed to send complaint result email to submitter", e);
            }
        }

        return complaintMapper.toComplaintResponseDto(complaint);
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('MANAGER')")
    public ComplaintResponseDto rejectComplaint(Long id, ProcessComplaintRequestDto dto) {
        log.info("Manager rejecting complaint request ID: {}", id);

        // 1. Get logged-in manager
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User manager = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        // 2. Find request
        ComplaintRequest complaint = complaintRequestRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.COMPLAINT_NOT_FOUND));

        // PRE-2 & BR-20: Target application currently has PENDING status
        if (complaint.getStatus() != RequestStatus.PENDING) {
            throw new AppException(ErrorCode.COMPLAINT_CONCURRENCY_CONFLICT);
        }

        // Concurrency Control (checking version)
        if (dto.version() != null && !complaint.getVersion().equals(dto.version())) {
            throw new AppException(ErrorCode.COMPLAINT_CONCURRENCY_CONFLICT);
        }

        // 3. Update status and notes
        complaint.setStatus(RequestStatus.REJECTED);
        complaint.setNotes(dto.notes());
        complaint = complaintRequestRepository.save(complaint);

        // 4. Audit Logging
        log.info("Audit Log - Manager ID: {}, Timestamp: {}, Action: {}, Request ID: {}, Notes: {}",
                manager.getUserId(), java.time.LocalDateTime.now(), "REJECT", id, dto.notes());

        // 5. In-app notification to the submitter
        try {
            String notificationContent = "Đơn khiếu nại \"" + complaint.getTitle() + "\" của bạn đã bị từ chối."
                    + (dto.notes() != null && !dto.notes().trim().isEmpty() ? " Ghi chú/Lý do: " + dto.notes() : "");

            NotificationCampaign campaign = NotificationCampaign.builder()
                    .title("Kết quả xử lý khiếu nại")
                    .content(notificationContent)
                    .channel(NotificationChannel.IN_APP)
                    .targetType(TargetType.INDIVIDUAL)
                    .targetValue(String.valueOf(complaint.getUser().getUserId()))
                    .build();
            campaign.setIsActive(true);
            campaign = campaignRepository.save(campaign);

            UserNotification userNotification = UserNotification.builder()
                    .campaign(campaign)
                    .user(complaint.getUser())
                    .isRead(false)
                    .build();
            userNotification.setIsActive(true);
            userNotificationRepository.save(userNotification);
        } catch (Exception e) {
            log.error("Failed to save in-app notification for complaint submitter", e);
        }

        // 6. Email notification
        User submitter = complaint.getUser();
        if (submitter != null && submitter.getEmail() != null) {
            try {
                emailService.sendComplaintResultEmail(
                        submitter.getEmail(),
                        submitter.getFullName() != null ? submitter.getFullName() : submitter.getEmail(),
                        complaint.getTitle(),
                        "REJECTED",
                        dto.notes()
                );
            } catch (Exception e) {
                log.error("Failed to send complaint result email to submitter", e);
            }
        }

        return complaintMapper.toComplaintResponseDto(complaint);
    }
}
