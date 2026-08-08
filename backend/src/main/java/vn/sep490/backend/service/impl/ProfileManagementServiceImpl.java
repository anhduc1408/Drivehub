package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.AssignSaleRequest;
import vn.sep490.backend.dto.request.CancelApprovalRequest;
import vn.sep490.backend.dto.response.ManagerProfileResponse;
import vn.sep490.backend.entity.Enrollment;
import vn.sep490.backend.entity.ProfileAuditLog;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.enums.ProfileStatus;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.ProfileManagementMapper;
import vn.sep490.backend.repository.EnrollmentRepository;
import vn.sep490.backend.repository.ProfileAuditLogRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.service.ProfileManagementService;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProfileManagementServiceImpl implements ProfileManagementService {

    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;
    private final ProfileAuditLogRepository profileAuditLogRepository;
    private final ProfileManagementMapper profileManagementMapper;

    @Override
    @Transactional(readOnly = true)
    public Page<ManagerProfileResponse> getProfilesByStatus(List<ProfileStatus> statuses, Boolean assigned, String keyword, String classType, Pageable pageable) {
        if (statuses == null || statuses.isEmpty()) {
            return Page.empty();
        }
        List<String> statusStrings = statuses.stream().map(Enum::name).collect(Collectors.toList());
        vn.sep490.backend.enums.CourseCategory category = null;
        if (classType != null && !classType.isBlank() && !classType.equals("ALL")) {
            category = vn.sep490.backend.enums.CourseCategory.valueOf(classType);
        }
        return enrollmentRepository.findByProfileStatusInAndAssigned(statusStrings, assigned, keyword, category, pageable)
                .map(profileManagementMapper::toManagerProfileResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ManagerProfileResponse> getProfilesBySale(Integer saleId, List<ProfileStatus> statuses, String keyword, String classType, Pageable pageable) {
        if (statuses == null || statuses.isEmpty()) {
            return Page.empty();
        }
        List<String> statusStrings = statuses.stream().map(Enum::name).collect(Collectors.toList());
        vn.sep490.backend.enums.CourseCategory category = null;
        if (classType != null && !classType.isBlank() && !classType.equals("ALL")) {
            category = vn.sep490.backend.enums.CourseCategory.valueOf(classType);
        }
        return enrollmentRepository.findBySale_UserIdAndProfileStatusIn(saleId, statusStrings, keyword, category, pageable)
                .map(profileManagementMapper::toManagerProfileResponse);
    }

    @Override
    @Transactional
    public ManagerProfileResponse delegateProfile(int learnerProfileId, AssignSaleRequest request, String ipAddress, Integer managerId) {
        Enrollment profile = getProfileByIdAndCheckVersion(learnerProfileId, request.getVersion());

        User sale = validateSale(request.getSaleId());

        profile.setSale(sale);
        enrollmentRepository.save(profile);
        
        logAudit(profile, sale, "DELEGATE_PROFILE", ipAddress, null);

        return profileManagementMapper.toManagerProfileResponse(profile);
    }

    @Override
    @Transactional
    public ManagerProfileResponse reassignProfile(int learnerProfileId, AssignSaleRequest request, String ipAddress, Integer managerId) {
        Enrollment profile = getProfileByIdAndCheckVersion(learnerProfileId, request.getVersion());

        // BR-29 (Revocation Lock Rule)
        if (ProfileStatus.APPROVED_IDENTITY.equals(profile.getProfileStatus())) {
            throw new AppException(ErrorCode.PROFILE_REVOCATION_LOCKED);
        }

        User sale = validateSale(request.getSaleId());
        profile.setSale(sale);
        
        enrollmentRepository.save(profile);
        logAudit(profile, sale, "REASSIGN_PROFILE", ipAddress, null);

        return profileManagementMapper.toManagerProfileResponse(profile);
    }

    @Override
    @Transactional
    public ManagerProfileResponse cancelApproval(int learnerProfileId, CancelApprovalRequest request, String ipAddress, Integer managerId) {
        Enrollment profile = getProfileByIdAndCheckVersion(learnerProfileId, request.getVersion());

        if (!ProfileStatus.APPROVED_IDENTITY.equals(profile.getProfileStatus())) {
            throw new AppException(ErrorCode.PROFILE_STATUS_INVALID);
        }

        User originalMaker = profile.getSale();

        // Rollback to REJECTED
        profile.setProfileStatus(ProfileStatus.REJECTED);
        profile.setRejectionReason(request.getRejectionReason());

        enrollmentRepository.save(profile);

        // register a Strike against the Maker
        logAudit(profile, originalMaker, "SPOT_CHECK_REJECT_STRIKE", ipAddress, null);

        return profileManagementMapper.toManagerProfileResponse(profile);
    }

    private Enrollment getProfileByIdAndCheckVersion(int enrollmentId, int requestVersion) {
        Enrollment profile = enrollmentRepository.findById((long) enrollmentId)
                .orElseThrow(() -> new AppException(ErrorCode.PROFILE_NOT_FOUND));

        if (!profile.getVersion().equals(requestVersion)) {
            throw new AppException(ErrorCode.PROFILE_CONCURRENCY_CONFLICT);
        }
        return profile;
    }

    private User validateSale(int saleId) {
        User sale = userRepository.findById(saleId)
                .orElseThrow(() -> new AppException(ErrorCode.SALE_NOT_FOUND));
        if (!Boolean.TRUE.equals(sale.getIsActive())) {
            throw new AppException(ErrorCode.SALE_INACTIVE);
        }
        return sale;
    }

    private void logAudit(Enrollment profile, User sale, String actionType, String ipAddress, String hash) {
        ProfileAuditLog log = ProfileAuditLog.builder()
                .enrollment(profile)
                .sale(sale)
                .actionType(actionType)
                .timestamp(LocalDateTime.now())
                .ipAddress(ipAddress != null ? ipAddress : "0.0.0.0")
                .imageSha256Hash(hash)
                .build();
        profileAuditLogRepository.save(log);
    }

    @Override
    @Transactional(readOnly = true)
    public List<vn.sep490.backend.dto.response.ProfileAuditLogResponse> getAuditLogs(int enrollmentId) {
        List<ProfileAuditLog> logs = profileAuditLogRepository.findByEnrollment_EnrollmentIdOrderByTimestampDesc((long) enrollmentId);
        return logs.stream().map(log -> vn.sep490.backend.dto.response.ProfileAuditLogResponse.builder()
                .id(log.getId())
                .actionType(log.getActionType())
                .timestamp(log.getTimestamp())
                .ipAddress(log.getIpAddress())
                .actorId(log.getSale() != null ? log.getSale().getUserId() : null)
                .actorName(log.getSale() != null ? log.getSale().getFullName() : null)
                .build()).collect(Collectors.toList());
    }
}
