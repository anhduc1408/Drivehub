package vn.sep490.backend.service.impl;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.NotificationRequest;
import vn.sep490.backend.dto.response.*;
import vn.sep490.backend.entity.*;
import vn.sep490.backend.enums.CourseStatus;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.repository.*;
import vn.sep490.backend.service.NotificationService;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class NotificationServiceImpl implements NotificationService {

    NotificationCampaignRepository campaignRepository;
    UserNotificationRepository userNotificationRepository;
    UserRepository userRepository;
    RoleRepository roleRepository;
    CourseRepository courseRepository;
    BatchRepository batchRepository;

    @Override
    @Transactional
    @PreAuthorize("hasRole('MANAGER') or hasRole('OWNER')")
    public NotificationCampaignResponse send(NotificationRequest request) {
        // 1. Create Campaign
        NotificationCampaign campaign = NotificationCampaign.builder()
                .title(request.getTitle())
                .content(request.getContent())
                .channel(request.getChannel())
                .targetType(request.getTargetType())
                .targetValue(request.getTargetValue())
                .build();
        campaign.setIsActive(true);
        campaign = campaignRepository.save(campaign);

        // 2. Resolve Recipients
        List<User> recipients = resolveRecipients(request);
        if (recipients.isEmpty()) {
            throw new AppException(ErrorCode.NO_RECIPIENTS_FOUND);
        }

        // 3. Create UserNotifications
        List<UserNotification> notifications = new ArrayList<>();
        for (User recipient : recipients) {
            UserNotification notification = UserNotification.builder()
                    .campaign(campaign)
                    .user(recipient)
                    .isRead(false)
                    .build();
            notification.setIsActive(true);
            notifications.add(notification);
        }
        userNotificationRepository.saveAll(notifications);

        // 4. Return response
        return mapToCampaignResponse(campaign, recipients.size());
    }

    private List<User> resolveRecipients(NotificationRequest request) {
        List<User> allActiveUsers = userRepository.findAll().stream()
                .filter(u -> Boolean.TRUE.equals(u.getIsActive()))
                .collect(Collectors.toList());

        switch (request.getTargetType()) {
            case ALL:
                return allActiveUsers.stream()
                        .filter(u -> u.getRoles() != null && u.getRoles().stream()
                                .anyMatch(r -> !r.getName().equalsIgnoreCase("USER")
                                        && !r.getName().equalsIgnoreCase("GUEST")))
                        .collect(Collectors.toList());
            case ROLE:
                String roleName = request.getTargetValue();
                return allActiveUsers.stream()
                        .filter(u -> hasRole(u, roleName))
                        .collect(Collectors.toList());
            case INDIVIDUAL:
                String targetEmail = request.getTargetValue();
                if (targetEmail == null || targetEmail.trim().isEmpty()) {
                    throw new AppException(ErrorCode.NO_RECIPIENTS_FOUND);
                }
                return allActiveUsers.stream()
                        .filter(u -> u.getEmail() != null && u.getEmail().equalsIgnoreCase(targetEmail.trim()))
                        .collect(Collectors.toList());
            case BATCH:
                // TBD: Add logic for BATCH later when batch relations to learners/instructors
                // are clearer
                return new ArrayList<>();
            case COURSE:
                // TBD: Add logic for COURSE later when course relations to learners are clearer
                return new ArrayList<>();
            default:
                return new ArrayList<>();
        }
    }

    private boolean hasRole(User user, String roleName) {
        if (user.getRoles() == null)
            return false;
        return user.getRoles().stream().anyMatch(r -> r.getName().equalsIgnoreCase(roleName));
    }

    @Override
    public PageResponse<UserNotificationResponse> getMyNotifications(Pageable pageable, String viewRole) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User currentUser = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        Page<UserNotification> page;
        if (viewRole != null && !viewRole.isBlank()) {
            page = userNotificationRepository
                    .findByUserIdWithRoleFilter(currentUser.getUserId(), viewRole.trim().toUpperCase(), pageable);
        } else {
            page = userNotificationRepository
                    .findByUser_UserIdOrderByCreatedAtDesc(currentUser.getUserId(), pageable);
        }

        PageResponse<UserNotificationResponse> response = new PageResponse<>();
        response.setPageNumber(page.getNumber() + 1);
        response.setPageSize(page.getSize());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setData(page.getContent().stream()
                .map(this::mapToUserNotificationResponse)
                .collect(Collectors.toList()));
        return response;
    }

    @Override
    @Transactional
    public void markAsRead(Long notificationId) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User currentUser = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        int updated = userNotificationRepository
                .markAsReadByIdAndUserId(notificationId, currentUser.getUserId());

        if (updated == 0) {
            throw new AppException(ErrorCode.NOTIFICATION_NOT_FOUND);
        }
    }

    @Override
    public long countUnread(String viewRole) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User currentUser = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        if (viewRole != null && !viewRole.isBlank()) {
            return userNotificationRepository
                    .countUnreadByUserIdWithRoleFilter(currentUser.getUserId(), viewRole.trim().toUpperCase());
        }
        return userNotificationRepository.countByUser_UserIdAndIsReadFalse(currentUser.getUserId());
    }

    @Override
    @PreAuthorize("hasRole('MANAGER') or hasRole('OWNER')")
    public PageResponse<NotificationCampaignResponse> getCampaigns(Pageable pageable) {
        Page<NotificationCampaign> page = campaignRepository.findAllByOrderByCreatedAtDesc(pageable);

        PageResponse<NotificationCampaignResponse> response = new PageResponse<>();
        response.setPageNumber(page.getNumber() + 1);
        response.setPageSize(page.getSize());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setData(page.getContent().stream()
                // For simplicity, we might not count recipients efficiently here if volume is
                // high,
                // but for MVP it's acceptable.
                .map(c -> mapToCampaignResponse(c, 0)) // 0 as placeholder for list view
                .collect(Collectors.toList()));
        return response;
    }

    private NotificationCampaignResponse mapToCampaignResponse(NotificationCampaign campaign, int recipientCount) {
        return NotificationCampaignResponse.builder()
                .id(campaign.getCampaignId())
                .title(campaign.getTitle())
                .content(campaign.getContent())
                .channel(campaign.getChannel())
                .targetType(campaign.getTargetType())
                .targetValue(campaign.getTargetValue())
                .recipientCount(recipientCount)
                .createdAt(campaign.getCreatedAt())
                .createdBy(campaign.getCreatedBy())
                .build();
    }

    private UserNotificationResponse mapToUserNotificationResponse(UserNotification n) {
        return UserNotificationResponse.builder()
                .id(n.getUserNotificationId())
                .campaignId(n.getCampaign().getCampaignId())
                .title(n.getCampaign().getTitle())
                .content(n.getCampaign().getContent())
                .channel(n.getCampaign().getChannel().name())
                .isRead(n.getIsRead())
                .createdAt(n.getCreatedAt())
                .build();
    }

    // ─── Lookup APIs ────────────────────────────────────────────

    private static final List<String> EXCLUDED_ROLES = Arrays.asList("USER", "GUEST", "MANAGER", "OWNER");

    @Override
    @PreAuthorize("hasRole('MANAGER') or hasRole('OWNER')")
    public List<UserLookupResponse> searchUsers(String keyword) {
        if (keyword == null || keyword.trim().length() < 2) {
            return List.of();
        }
        return userRepository.searchByEmailOrName(keyword.trim()).stream()
                .map(u -> UserLookupResponse.builder()
                        .userId(u.getUserId())
                        .email(u.getEmail())
                        .fullName(u.getFullName())
                        .build())
                .limit(20)
                .collect(Collectors.toList());
    }

    @Override
    @PreAuthorize("hasRole('MANAGER') or hasRole('OWNER')")
    public List<RoleLookupResponse> getRoles() {
        return roleRepository.findAll().stream()
                .filter(r -> !EXCLUDED_ROLES.contains(r.getName().toUpperCase()))
                .map(r -> RoleLookupResponse.builder()
                        .name(r.getName())
                        .description(r.getDescription())
                        .build())
                .collect(Collectors.toList());
    }

    @Override
    @PreAuthorize("hasRole('MANAGER') or hasRole('OWNER')")
    public List<CourseLookupResponse> getCourses() {
        return courseRepository.findAll().stream()
                .filter(c -> c.getStatus() == CourseStatus.PUBLISHED && c.getIsActive() != null && c.getIsActive())
                .map(c -> CourseLookupResponse.builder()
                        .courseId(c.getCourseId())
                        .name(c.getName())
                        .build())
                .collect(Collectors.toList());
    }

    @Override
    @PreAuthorize("hasRole('MANAGER') or hasRole('OWNER')")
    public List<BatchLookupResponse> getBatches(Long courseId) {
        List<Batch> batches;
        if (courseId != null) {
            batches = batchRepository.findActiveBatchesByCourseId(courseId);
        } else {
            batches = batchRepository.findAllActiveBatches();
        }
        return batches.stream()
                .map(b -> BatchLookupResponse.builder()
                        .batchId(b.getBatchId())
                        .name(b.getName())
                        .courseName(b.getCourse().getName())
                        .build())
                .collect(Collectors.toList());
    }
}
