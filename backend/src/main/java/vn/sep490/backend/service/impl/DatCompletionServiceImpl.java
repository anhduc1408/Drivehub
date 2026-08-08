// c:/Code/DoAn/backend/src/main/java/vn/sep490/backend/service/impl/DatCompletionServiceImpl.java
package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.DatCompletionRequestDto;
import vn.sep490.backend.dto.response.DatCompletionResponseDto;
import vn.sep490.backend.dto.response.LearnerSearchResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.entity.*;
import vn.sep490.backend.enums.NotificationChannel;
import vn.sep490.backend.enums.RequestStatus;
import vn.sep490.backend.enums.TargetType;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.DatCompletionMapper;
import vn.sep490.backend.repository.*;
import vn.sep490.backend.service.DatCompletionService;

import vn.sep490.backend.dto.request.RejectDatRequestDto;
import vn.sep490.backend.enums.SalaryType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class DatCompletionServiceImpl implements DatCompletionService {

    private final UserRepository userRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final DatCompletionRequestRepository datCompletionRequestRepository;
    private final BookingRepository bookingRepository;
    private final NotificationCampaignRepository campaignRepository;
    private final UserNotificationRepository userNotificationRepository;
    private final DatCompletionMapper datCompletionMapper;
    private final LearnerProfileRepository learnerProfileRepository;
    private final InstructorSalaryConfigRepository instructorSalaryConfigRepository;
    private final SalaryRecordRepository salaryRecordRepository;
    private final vn.sep490.backend.service.EmailService emailService;

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public LearnerSearchResponse searchLearner(String query) {
        log.info("Searching learner with query: {}", query);
        if (query == null || query.trim().isEmpty()) {
            throw new AppException(ErrorCode.USER_NOT_EXISTED);
        }
        
        String cleanQuery = query.trim();
        User learner = null;
        
        // 1. Try search by email
        if (cleanQuery.contains("@")) {
            learner = userRepository.findByEmail(cleanQuery).orElse(null);
        }
        
        // 2. Try search by userId (if numeric)
        if (learner == null && cleanQuery.matches("\\d+")) {
            try {
                int userId = Integer.parseInt(cleanQuery);
                learner = userRepository.findById(userId).orElse(null);
            } catch (NumberFormatException e) {
                // Ignore and fallback to phone
            }
        }
        
        // 3. Try search by phone
        if (learner == null) {
            learner = userRepository.findByPhone(cleanQuery).orElse(null);
        }
        
        if (learner == null) {
            throw new AppException(ErrorCode.USER_NOT_EXISTED);
        }

        boolean isLearner = learner.getRoles().stream()
                .anyMatch(role -> role.getName().equalsIgnoreCase("LEARNER"));
        if (!isLearner) {
            throw new AppException(ErrorCode.USER_NOT_EXISTED);
        }

        List<Enrollment> registrations = enrollmentRepository.findByLearner_UserId(learner.getUserId());
        if (registrations.isEmpty()) {
            throw new AppException(ErrorCode.REGISTRATION_NOT_FOUND);
        }

        // Return registration information (taking the most recent/first one)
        Enrollment activeRegistration = registrations.get(0);
        Course course = activeRegistration.getCourse();

        return new LearnerSearchResponse(
                learner.getUserId(),
                learner.getFullName(),
                learner.getEmail(),
                learner.getPhone(),
                learner.getAvatarUrl(),
                activeRegistration.getEnrollmentId(),
                course != null ? course.getCourseId() : null,
                course != null ? course.getName() : "Khóa học"
        );
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public DatCompletionResponseDto createRequest(DatCompletionRequestDto request) {
        log.info("Creating DAT Completion Request for learner ID: {}", request.learnerId());

        // 1. Get logged-in instructor
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User instructor = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        // 2. Find learner and enrollment
        User learner = userRepository.findById(request.learnerId())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        Enrollment enrollment = enrollmentRepository.findById(request.registrationId())
                .orElseThrow(() -> new AppException(ErrorCode.REGISTRATION_NOT_FOUND));

        if (enrollment.getLearner().getUserId() != learner.getUserId()) {
            throw new AppException(ErrorCode.INVALID_KEY);
        }

        // 3. Prevent duplicate requests (Pending or Approved)
        boolean hasPending = datCompletionRequestRepository
                .findByEnrollment_EnrollmentIdAndStatus(request.registrationId(), RequestStatus.PENDING).isPresent();
        if (hasPending) {
            throw new AppException(ErrorCode.DAT_REQUEST_ALREADY_PENDING);
        }

        boolean hasApproved = datCompletionRequestRepository
                .findByEnrollment_EnrollmentIdAndStatus(request.registrationId(), RequestStatus.APPROVED).isPresent();
        if (hasApproved) {
            throw new AppException(ErrorCode.DAT_REQUEST_ALREADY_APPROVED);
        }

        // 4. Auto-detect vehicleType từ booking gần nhất của enrollment
        vn.sep490.backend.enums.VehicleType detectedVehicleType = vn.sep490.backend.enums.VehicleType.CENTER_VEHICLE;
        try {
            var latestBookingOpt = bookingRepository
                    .findTopByEnrollment_EnrollmentIdOrderByBookingDateDescTimeSlotDesc(enrollment.getEnrollmentId());
            if (latestBookingOpt.isPresent() && latestBookingOpt.get().getVehicleType() != null) {
                detectedVehicleType = latestBookingOpt.get().getVehicleType();
            }
        } catch (Exception e) {
            log.warn("Could not determine vehicleType from booking for enrollment {}: {}", enrollment.getEnrollmentId(), e.getMessage());
        }

        // 5. Save request
        DatCompletionRequest datCompletionRequest = DatCompletionRequest.builder()
                .instructor(instructor)
                .learner(learner)
                .enrollment(enrollment)
                .course(enrollment.getCourse())
                .status(RequestStatus.PENDING)
                .note(request.note())
                .vehicleType(detectedVehicleType)
                .build();

        datCompletionRequest = datCompletionRequestRepository.save(datCompletionRequest);

        // 5. Send real-time notification to all Managers
        try {
            String managerNotificationTitle = "Yêu cầu duyệt DAT mới";
            String managerNotificationContent = String.format(
                    "Giảng viên %s đã gửi yêu cầu xác nhận hoàn thành DAT Đường Trường cho học viên %s (Mã HV: %d).",
                    instructor.getFullName() != null ? instructor.getFullName() : instructor.getEmail(),
                    learner.getFullName() != null ? learner.getFullName() : learner.getEmail(),
                    learner.getUserId()
            );

            NotificationCampaign campaign = NotificationCampaign.builder()
                    .title(managerNotificationTitle)
                    .content(managerNotificationContent)
                    .channel(NotificationChannel.IN_APP)
                    .targetType(TargetType.ROLE)
                    .targetValue("MANAGER")
                    .build();
            campaign.setIsActive(true);
            campaign = campaignRepository.save(campaign);

            List<User> managers = userRepository.findUsersByRoleName("MANAGER");
            List<UserNotification> userNotifications = new ArrayList<>();
            for (User manager : managers) {
                UserNotification userNotification = UserNotification.builder()
                        .campaign(campaign)
                        .user(manager)
                        .isRead(false)
                        .build();
                userNotification.setIsActive(true);
                userNotifications.add(userNotification);
            }
            if (!userNotifications.isEmpty()) {
                userNotificationRepository.saveAll(userNotifications);
            }
            log.info("Successfully sent DAT Completion Request notification to {} managers", managers.size());
        } catch (Exception e) {
            log.error("Failed to generate system notifications for managers", e);
            // Non-blocking notification error so request submission doesn't fail
        }

        return datCompletionMapper.toResponseDto(datCompletionRequest);
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public PageResponse<DatCompletionResponseDto> getInstructorRequests(Pageable pageable) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User instructor = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        log.info("Fetching DAT Completion Requests for Instructor ID: {}", instructor.getUserId());
        Page<DatCompletionRequest> page = datCompletionRequestRepository
                .findByInstructor_UserIdOrderByCreatedAtDesc(instructor.getUserId(), pageable);

        PageResponse<DatCompletionResponseDto> response = new PageResponse<>();
        response.setPageNumber(page.getNumber() + 1);
        response.setPageSize(page.getSize());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setData(page.getContent().stream()
                .map(datCompletionMapper::toResponseDto)
                .collect(Collectors.toList()));
        return response;
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('MANAGER')")
    public PageResponse<DatCompletionResponseDto> getAllRequests(String search, RequestStatus status, Pageable pageable) {
        log.info("Manager fetching all DAT completion requests. Search: {}, Status: {}", search, status);
        Page<DatCompletionRequest> page = datCompletionRequestRepository.searchRequests(search, status, pageable);
        
        PageResponse<DatCompletionResponseDto> response = new PageResponse<>();
        response.setPageNumber(page.getNumber() + 1);
        response.setPageSize(page.getSize());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setData(page.getContent().stream()
                .map(datCompletionMapper::toResponseDto)
                .collect(Collectors.toList()));
        return response;
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('MANAGER')")
    public DatCompletionResponseDto approveRequest(Long id) {
        log.info("Manager approving DAT completion request ID: {}", id);
        
        // 1. Get logged-in manager
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User manager = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        // 2. Find request
        DatCompletionRequest request = datCompletionRequestRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.DAT_REQUEST_NOT_FOUND));

        if (request.getStatus() != RequestStatus.PENDING) {
            throw new AppException(ErrorCode.DAT_REQUEST_NOT_PENDING);
        }

        // 3. Update Request Status
        request.setStatus(RequestStatus.APPROVED);
        request.setApprovedAt(LocalDateTime.now());
        request.setReviewedBy(manager);
        datCompletionRequestRepository.save(request);

        // 4. Update Learner Profile
        User learner = request.getLearner();
        LearnerProfile learnerProfile = learnerProfileRepository.findByUser_UserId(learner.getUserId())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        learnerProfile.setDatCompleted(true);
        learnerProfileRepository.save(learnerProfile);

        // 5. Calculate and Log Instructor Salary Record
        Course course = request.getCourse();
        BigDecimal bonusAmount = BigDecimal.ZERO;
        if (course != null) {
            LocalDate today = LocalDate.now();
            var configOpt = instructorSalaryConfigRepository
                    .findFirstByCourse_CourseIdAndEffectiveFromLessThanEqualOrderByEffectiveFromDesc(
                            course.getCourseId(), today);
            if (configOpt.isPresent()) {
                InstructorSalaryConfig cfg = configOpt.get();
                // Chọn mức thưởng theo loại xe học viên đã sử dụng
                vn.sep490.backend.enums.VehicleType vt = request.getVehicleType();
                if (vt == vn.sep490.backend.enums.VehicleType.PRIVATE_VEHICLE
                        && cfg.getPrivateVehicleDatBonus() != null) {
                    bonusAmount = cfg.getPrivateVehicleDatBonus();
                } else if (cfg.getDatCompletionBonus() != null) {
                    bonusAmount = cfg.getDatCompletionBonus();
                }
            } else {
                log.warn("No active InstructorSalaryConfig found for course: {}. Defaulting bonus to 0.", course.getName());
            }
        }

        LocalDate today = LocalDate.now();
        SalaryRecord salaryRecord = SalaryRecord.builder()
                .instructor(request.getInstructor())
                .amount(bonusAmount)
                .salaryType(SalaryType.DAT_COMPLETION_BONUS)
                .description(String.format("Thưởng hoàn thành DAT Đường Trường - Học viên %s (%s)", 
                        learner.getFullName() != null ? learner.getFullName() : learner.getEmail(), 
                        learner.getPhone() != null ? learner.getPhone() : ""))
                .month(today.getMonthValue())
                .year(today.getYear())
                .referenceId(request.getDatCompletionRequestId())
                .build();
        salaryRecord.setIsActive(true);
        salaryRecordRepository.save(salaryRecord);

        log.info("Successfully approved DAT completion request ID: {}, logged salary bonus of {}", id, bonusAmount);
        return datCompletionMapper.toResponseDto(request);
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('MANAGER')")
    public DatCompletionResponseDto rejectRequest(Long id, RejectDatRequestDto dto) {
        log.info("Manager rejecting DAT completion request ID: {}", id);
        
        // 1. Get logged-in manager
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User manager = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        // 2. Find request
        DatCompletionRequest request = datCompletionRequestRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.DAT_REQUEST_NOT_FOUND));

        if (request.getStatus() != RequestStatus.PENDING) {
            throw new AppException(ErrorCode.DAT_REQUEST_NOT_PENDING);
        }

        // 3. Update Request Status
        request.setStatus(RequestStatus.REJECTED);
        request.setRejectReason(dto.rejectReason());
        request.setReviewedBy(manager);
        datCompletionRequestRepository.save(request);

        // 4. Send Email Notification asynchronously to corresponding Instructor
        User instructor = request.getInstructor();
        User learner = request.getLearner();
        if (instructor != null && instructor.getEmail() != null) {
            try {
                emailService.sendDatRejectionEmail(
                        instructor.getEmail(),
                        instructor.getFullName() != null ? instructor.getFullName() : instructor.getEmail(),
                        learner.getFullName() != null ? learner.getFullName() : learner.getEmail(),
                        dto.rejectReason()
                );
                log.info("Sent DAT Completion Request Rejection email to instructor: {}", instructor.getEmail());
            } catch (Exception e) {
                log.error("Failed to send DAT Completion Rejection email to instructor", e);
            }
        }

        log.info("Successfully rejected DAT completion request ID: {}", id);
        return datCompletionMapper.toResponseDto(request);
    }
}
