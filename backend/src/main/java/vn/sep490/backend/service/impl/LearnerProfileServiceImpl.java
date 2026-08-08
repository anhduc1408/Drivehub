package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import vn.sep490.backend.dto.request.ProfileApproveRequest;
import vn.sep490.backend.dto.request.ProfileRejectRequest;
import vn.sep490.backend.dto.response.LearnerProfileResponse;
import vn.sep490.backend.entity.LearnerProfile;
import vn.sep490.backend.entity.ProfileAuditLog;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.enums.ProfileStatus;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.LearnerProfileMapper;
import vn.sep490.backend.repository.LearnerProfileRepository;
import vn.sep490.backend.repository.ProfileAuditLogRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.service.LearnerProfileService;
import vn.sep490.backend.service.OpenCvValidationService;
import vn.sep490.backend.utils.AesEncryptionUtil;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class LearnerProfileServiceImpl implements LearnerProfileService {

    private final vn.sep490.backend.repository.EnrollmentRepository enrollmentRepository;
    private final ProfileAuditLogRepository profileAuditLogRepository;
    private final UserRepository userRepository;
    private final vn.sep490.backend.repository.LearnerProfileRepository learnerProfileRepository;
    private final LearnerProfileMapper learnerProfileMapper;
    private final AesEncryptionUtil aesEncryptionUtil;
    private final OpenCvValidationService openCvValidationService;

    private User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null) {
            return userRepository.findByEmail(auth.getName())
                    .orElseThrow(() -> new AccessDeniedException("Unauthorized"));
        }
        throw new AccessDeniedException("Unauthorized");
    }

    private String getClientIp() {
        String ip = "Unknown IP";
        if (RequestContextHolder.getRequestAttributes() != null) {
            ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            ip = attributes.getRequest().getRemoteAddr();
        }
        return ip;
    }

    private String computeSha256(String input) {
        if (input == null) return null;
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] encodedhash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder(2 * encodedhash.length);
            for (byte b : encodedhash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) {
                    hexString.append('0');
                }
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("SHA-256 Algorithm not found", e);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public LearnerProfileResponse getProfile(int id) {
        vn.sep490.backend.entity.Enrollment profile = enrollmentRepository.findById((long) id)
                .orElseThrow(() -> new AppException(ErrorCode.PROFILE_NOT_FOUND));
        LearnerProfile learnerProfile = null;
        if (profile.getLearner() != null) {
            learnerProfile = learnerProfileRepository.findByUser_UserId(profile.getLearner().getUserId()).orElse(null);
        }
        return learnerProfileMapper.toResponse(profile, learnerProfile);
    }

    @Override
    @Transactional
    public LearnerProfileResponse approveProfile(int id, ProfileApproveRequest request) {
        vn.sep490.backend.entity.Enrollment profile = enrollmentRepository.findById((long) id)
                .orElseThrow(() -> new AppException(ErrorCode.PROFILE_NOT_FOUND));

        if (request.version() != null && !request.version().equals(profile.getVersion())) {
            throw new org.springframework.dao.OptimisticLockingFailureException("Hồ sơ vừa bị thay đổi. Vui lòng làm mới trang.");
        }

        if (!ProfileStatus.PENDING_SALE_REVIEW.equals(profile.getProfileStatus())) {
            throw new IllegalArgumentException("Hồ sơ không ở trạng thái chờ duyệt.");
        }

        // Dummy hash logic
        String hash = computeSha256(request.tempImageUrl());

        LearnerProfile learnerProfile = null;
        if (profile.getLearner() != null) {
            learnerProfile = learnerProfileRepository.findByUser_UserId(profile.getLearner().getUserId()).orElse(null);
        }

        if (request.tempImageUrl() != null && !request.tempImageUrl().isBlank()) {
            if (learnerProfile != null) {
                if (learnerProfile.getPortraitImgEnc() != null) {
                    try {
                        aesEncryptionUtil.deleteFile(learnerProfile.getPortraitImgEnc());
                    } catch (Exception ignored) {}
                }
                try {
                    String encPath = aesEncryptionUtil.encryptAndSaveFile(request.tempImageUrl(), "portrait");
                    learnerProfile.setPortraitImgEnc(encPath);
                } catch (Exception e) {
                    log.error("Failed to encrypt and save portrait image", e);
                    throw new RuntimeException("Lỗi hệ thống khi lưu ảnh chân dung.");
                }
            }
        }

        profile.setProfileStatus(ProfileStatus.APPROVED_IDENTITY);
        profile.setRejectionReason(null);
        User currentUser = getCurrentUser();
        if (profile.getSale() == null) {
            profile.setSale(currentUser);
        }
        vn.sep490.backend.entity.Enrollment savedProfile = enrollmentRepository.save(profile);

        // Update User
        User profileUser = profile.getLearner();
        if (profileUser != null) {
            profileUser.setFullName(request.fullName());
            profileUser.setAddress(request.address());
            try {
                if (request.dob() != null && !request.dob().isBlank()) {
                    profileUser.setDob(new java.text.SimpleDateFormat("dd/MM/yyyy").parse(request.dob()));
                }
            } catch (Exception e) {
                log.warn("Failed to parse DOB: {}", request.dob(), e);
            }
            userRepository.save(profileUser);
        }

        // Update LearnerProfile
        if (profileUser != null) {
            if (learnerProfile == null) {
                learnerProfile = vn.sep490.backend.entity.LearnerProfile.builder()
                        .user(profileUser)
                        .cccdNumber(request.cccdNumber())
                        .isDatCompleted(false)
                        .practiceQuota(40)
                        .usedSlots(0)
                        .build();
            } else {
                learnerProfile.setCccdNumber(request.cccdNumber());
            }
            learnerProfile = learnerProfileRepository.save(learnerProfile);
        }

        ProfileAuditLog auditLog = ProfileAuditLog.builder()
                .enrollment(savedProfile)
                .sale(currentUser)
                .actionType("APPROVE")
                .timestamp(LocalDateTime.now())
                .ipAddress(getClientIp())
                .build();
        profileAuditLogRepository.save(auditLog);

        return learnerProfileMapper.toResponse(savedProfile, learnerProfile);
    }

    @Override
    @Transactional
    public void updatePortrait(int id, String base64Image) {
        vn.sep490.backend.entity.Enrollment profile = enrollmentRepository.findById((long) id)
                .orElseThrow(() -> new AppException(ErrorCode.PROFILE_NOT_FOUND));

        LearnerProfile learnerProfile = null;
        if (profile.getLearner() != null) {
            learnerProfile = learnerProfileRepository.findByUser_UserId(profile.getLearner().getUserId()).orElse(null);
        }

        if (learnerProfile != null && base64Image != null && !base64Image.isBlank()) {
            if (learnerProfile.getPortraitImgEnc() != null) {
                try {
                    aesEncryptionUtil.deleteFile(learnerProfile.getPortraitImgEnc());
                } catch (Exception ignored) {}
            }
            try {
                String encPath = aesEncryptionUtil.encryptAndSaveFile(base64Image, "portrait");
                learnerProfile.setPortraitImgEnc(encPath);
                learnerProfileRepository.save(learnerProfile);
            } catch (Exception e) {
                log.error("Failed to encrypt and save portrait image", e);
                throw new RuntimeException("Lỗi hệ thống khi lưu ảnh chân dung.");
            }
        }
    }

    @Override
    @Transactional
    public LearnerProfileResponse rejectProfile(int id, ProfileRejectRequest request) {
        vn.sep490.backend.entity.Enrollment profile = enrollmentRepository.findById((long) id)
                .orElseThrow(() -> new AppException(ErrorCode.PROFILE_NOT_FOUND));

        if (request.version() != null && !request.version().equals(profile.getVersion())) {
            throw new org.springframework.dao.OptimisticLockingFailureException("Hồ sơ vừa bị thay đổi. Vui lòng làm mới trang.");
        }

        if (!ProfileStatus.PENDING_SALE_REVIEW.equals(profile.getProfileStatus())) {
            throw new IllegalArgumentException("Hồ sơ không ở trạng thái chờ duyệt.");
        }

        profile.setProfileStatus(ProfileStatus.REJECTED);
        profile.setRejectionReason(request.rejectionReason());
        User currentUser = getCurrentUser();
        if (profile.getSale() == null) {
            profile.setSale(currentUser);
        }
        vn.sep490.backend.entity.Enrollment savedProfile = enrollmentRepository.save(profile);

        ProfileAuditLog auditLog = ProfileAuditLog.builder()
                .enrollment(savedProfile)
                .sale(currentUser)
                .actionType("REJECT")
                .timestamp(LocalDateTime.now())
                .ipAddress(getClientIp())
                .build();
        profileAuditLogRepository.save(auditLog);

        LearnerProfile learnerProfile = null;
        if (savedProfile.getLearner() != null) {
            learnerProfile = learnerProfileRepository.findByUser_UserId(savedProfile.getLearner().getUserId()).orElse(null);
        }
        return learnerProfileMapper.toResponse(savedProfile, learnerProfile);
    }

    @Override
    @Transactional(readOnly = true)
    public vn.sep490.backend.dto.response.VneidExtractionResponse extractVneid(int id) {
        vn.sep490.backend.entity.Enrollment profile = enrollmentRepository.findById((long) id)
                .orElseThrow(() -> new AppException(ErrorCode.PROFILE_NOT_FOUND));
        
        LearnerProfile learnerProfile = null;
        if (profile.getLearner() != null) {
            learnerProfile = learnerProfileRepository.findByUser_UserId(profile.getLearner().getUserId()).orElse(null);
        }

        if (learnerProfile == null || learnerProfile.getVneidImgEnc() == null) {
            return new vn.sep490.backend.dto.response.VneidExtractionResponse("", "", "", "");
        }

        String base64Image = aesEncryptionUtil.decryptAndLoadFile(learnerProfile.getVneidImgEnc());
        if (base64Image == null) {
            return new vn.sep490.backend.dto.response.VneidExtractionResponse("", "", "", "");
        }

        return openCvValidationService.extractVneidInfo(base64Image);
    }
}
