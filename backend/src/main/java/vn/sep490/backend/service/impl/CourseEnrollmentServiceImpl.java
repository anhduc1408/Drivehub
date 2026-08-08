package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.EnrollmentSubmitRequest;
import vn.sep490.backend.dto.response.EnrollmentResponse;
import vn.sep490.backend.entity.Course;
import vn.sep490.backend.entity.Enrollment;
import vn.sep490.backend.entity.LearnerProfile;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.enums.CourseCategory;
import vn.sep490.backend.enums.ProfileStatus;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.LearnerProfileMapper; // Wait, maybe we don't have CourseEnrollmentMapper anymore? I'll need to create or fix it.
import vn.sep490.backend.repository.EnrollmentRepository;
import vn.sep490.backend.repository.CourseRepository;
import vn.sep490.backend.repository.LearnerProfileRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.service.CourseEnrollmentService;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.Date;
import java.util.List;
import java.util.Optional;

import vn.sep490.backend.service.OpenCvValidationService;
import vn.sep490.backend.utils.AesEncryptionUtil;

@Service
@RequiredArgsConstructor
@Slf4j
public class CourseEnrollmentServiceImpl implements CourseEnrollmentService {

    private final LearnerProfileRepository learnerProfileRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseRepository courseRepository;
    private final UserRepository userRepository;
    // Note: I will need to fix the mapper return type later, assuming we will have a unified one or fix the interface.
    private final OpenCvValidationService openCvValidationService;
    private final AesEncryptionUtil aesEncryptionUtil;

    @Override
    @Transactional
    public EnrollmentResponse submitEnrollment(Integer userId, EnrollmentSubmitRequest request, String clientIp) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        Course course = courseRepository.findById(request.courseId())
                .orElseThrow(() -> new AppException(ErrorCode.COURSE_NOT_FOUND));

        boolean softBypassTriggered = false;

        // Process Learner Profile
        LearnerProfile learnerProfile = learnerProfileRepository.findByUser_UserId(userId).orElse(null);
        if (learnerProfile == null) {
            learnerProfile = new LearnerProfile();
            learnerProfile.setUser(user);
            learnerProfile.setCccdFrontEnc("");
            learnerProfile.setCccdBackEnc("");
            learnerProfile.setSignatureImgEnc("");
            learnerProfile.setPracticeQuota(0);
            learnerProfile.setUsedSlots(0);
            learnerProfile.setDatCompleted(false);
        }

        if (request.vneidImgEnc() != null && !request.vneidImgEnc().isBlank()) {
            if (learnerProfile.getVneidImgEnc() != null && !learnerProfile.getVneidImgEnc().isEmpty()) {
                aesEncryptionUtil.deleteFile(learnerProfile.getVneidImgEnc());
            }
            learnerProfile.setVneidImgEnc(aesEncryptionUtil.encryptAndSaveFile(request.vneidImgEnc(), "vneid"));
        }

        if (request.cccdFrontEnc() != null && !request.cccdFrontEnc().isBlank()) {
            if (learnerProfile.getCccdFrontEnc() != null && !learnerProfile.getCccdFrontEnc().isEmpty()) {
                aesEncryptionUtil.deleteFile(learnerProfile.getCccdFrontEnc());
            }
            learnerProfile.setCccdFrontEnc(aesEncryptionUtil.encryptAndSaveFile(request.cccdFrontEnc(), "cccd_front"));
        }

        if (request.cccdBackEnc() != null && !request.cccdBackEnc().isBlank()) {
            if (learnerProfile.getCccdBackEnc() != null && !learnerProfile.getCccdBackEnc().isEmpty()) {
                aesEncryptionUtil.deleteFile(learnerProfile.getCccdBackEnc());
            }
            learnerProfile.setCccdBackEnc(aesEncryptionUtil.encryptAndSaveFile(request.cccdBackEnc(), "cccd_back"));
        }

        if (request.signatureImgEnc() != null && !request.signatureImgEnc().isBlank()) {
            if (request.signatureImgEnc().length() < 100) {
                throw new IllegalArgumentException("Mật độ chữ ký quá thấp hoặc trống. Vui lòng ký rõ ràng hơn.");
            }
            if (learnerProfile.getSignatureImgEnc() != null && !learnerProfile.getSignatureImgEnc().isEmpty()) {
                aesEncryptionUtil.deleteFile(learnerProfile.getSignatureImgEnc());
            }
            learnerProfile.setSignatureImgEnc(aesEncryptionUtil.encryptAndSaveFile(request.signatureImgEnc(), "signature"));
        }

        learnerProfile = learnerProfileRepository.save(learnerProfile);

        // Find existing Enrollment (from payment)
        List<Enrollment> existingList = enrollmentRepository.findByLearner_UserId(userId);
        Enrollment enrollment = existingList.stream()
                .filter(e -> e.getCourse().getCourseId().equals(request.courseId()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Bạn chưa thanh toán cho khóa học này."));

        ProfileStatus existingStatus = enrollment.getProfileStatus();
        if (existingStatus == ProfileStatus.PENDING_SALE_REVIEW || existingStatus == ProfileStatus.APPROVED_IDENTITY) {
            throw new IllegalArgumentException("Hồ sơ của bạn đang ở trạng thái \"" + existingStatus.name() + "\" và không thể chỉnh sửa.");
        }

        if (softBypassTriggered) {
            enrollment.setImageQualityFlag("@LOW_QUALITY");
        }

        if (!request.isDraft()) {
            if (learnerProfile.getCccdFrontEnc() == null || learnerProfile.getCccdFrontEnc().isBlank()) {
                throw new IllegalArgumentException("Ảnh mặt trước CCCD là bắt buộc khi nộp hồ sơ.");
            }
            if (learnerProfile.getCccdBackEnc() == null || learnerProfile.getCccdBackEnc().isBlank()) {
                throw new IllegalArgumentException("Ảnh mặt sau CCCD là bắt buộc khi nộp hồ sơ.");
            }
            if (learnerProfile.getSignatureImgEnc() == null || learnerProfile.getSignatureImgEnc().isBlank()) {
                throw new IllegalArgumentException("Chữ ký là bắt buộc khi nộp hồ sơ.");
            }

            if (request.classType() == CourseCategory.A1 || request.classType() == CourseCategory.A) {
                if (request.medicalExamDate() == null) {
                    throw new IllegalArgumentException("Ngày khám sức khỏe là bắt buộc đối với khóa học xe máy.");
                }
                LocalDate examDate = request.medicalExamDate().toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
                LocalDate today = LocalDate.now();
                long monthsBetween = ChronoUnit.MONTHS.between(examDate, today);
                
                if (examDate.isAfter(today) || monthsBetween > 6) {
                    throw new IllegalArgumentException("Ngày khám sức khỏe không hợp lệ hoặc đã quá 6 tháng.");
                }
                enrollment.setMedicalExamDate(request.medicalExamDate());
                enrollment.setMedicalStatus("MEDICAL_VALID");
            } else if (request.classType() == CourseCategory.B) {
                enrollment.setMedicalExamDate(null);
                enrollment.setMedicalStatus("MEDICAL_MISSING");
            }

            if (request.requestTheoryExemption()) {
                if ((request.gplxImgEnc() == null || request.gplxImgEnc().isBlank()) && 
                    (enrollment.getGplxImgEnc() == null || enrollment.getGplxImgEnc().isBlank())) {
                    throw new IllegalArgumentException("Ảnh giấy phép lái xe (GPLX) là bắt buộc để miễn thi lý thuyết.");
                }
                enrollment.setRequestTheoryExemption(true);
                
                if (request.gplxImgEnc() != null && !request.gplxImgEnc().isBlank()) {
                    var valGplx = openCvValidationService.validateImage(request.gplxImgEnc(), "GPLX", userId);
                    if (!valGplx.isValid()) throw new IllegalArgumentException("GPLX: " + valGplx.message());
                    if (valGplx.isSoftBypass()) enrollment.setImageQualityFlag("@LOW_QUALITY");

                    if (enrollment.getGplxImgEnc() != null && !enrollment.getGplxImgEnc().isEmpty()) {
                        aesEncryptionUtil.deleteFile(enrollment.getGplxImgEnc());
                    }
                    enrollment.setGplxImgEnc(aesEncryptionUtil.encryptAndSaveFile(request.gplxImgEnc(), "gplx"));
                }
            } else {
                enrollment.setRequestTheoryExemption(false);
            }

            enrollment.setProfileStatus(ProfileStatus.PENDING_SALE_REVIEW);

            String timestamp = String.valueOf(System.currentTimeMillis());
            String signaturePath = learnerProfile.getSignatureImgEnc() != null ? learnerProfile.getSignatureImgEnc() : "NULL";
            String payload = user.getFullName() + "|" + "OCR_PENDING" + "|" + course.getCourseId() + "|" + 
                             signaturePath + "|" + clientIp + "|" + timestamp;
            enrollment.setLegalSnapshot(generateSha256(payload));
        } else {
            enrollment.setProfileStatus(ProfileStatus.DRAFTING);
            if (request.classType() == CourseCategory.A1 || request.classType() == CourseCategory.A) {
                enrollment.setMedicalExamDate(request.medicalExamDate());
                enrollment.setMedicalStatus("MEDICAL_MISSING");
            } else if (request.classType() == CourseCategory.B) {
                enrollment.setMedicalExamDate(null);
                enrollment.setMedicalStatus("MEDICAL_MISSING");
            }
            enrollment.setRequestTheoryExemption(request.requestTheoryExemption());
            if (request.gplxImgEnc() != null && !request.gplxImgEnc().isBlank()) {
                if (enrollment.getGplxImgEnc() != null && !enrollment.getGplxImgEnc().isEmpty()) {
                    aesEncryptionUtil.deleteFile(enrollment.getGplxImgEnc());
                }
                enrollment.setGplxImgEnc(aesEncryptionUtil.encryptAndSaveFile(request.gplxImgEnc(), "gplx"));
            }
        }

        return mapToResponse(enrollment);
    }

    @Override
    public vn.sep490.backend.dto.response.EnrollmentContextResponse getEnrollmentContext(Integer userId) {
        java.util.List<Enrollment> enrollments = enrollmentRepository.findByLearner_UserId(userId);
        
        java.util.List<vn.sep490.backend.dto.response.EnrollmentContextResponse.RegistrationSummary> summaries = enrollments.stream()
            .map(e -> new vn.sep490.backend.dto.response.EnrollmentContextResponse.RegistrationSummary(
                e.getCourse() != null ? e.getCourse().getCourseId() : null,
                e.getCourse() != null ? e.getCourse().getName() : null,
                e.getCategory(),
                mapToResponse(e)
            )).toList();

        if (summaries.isEmpty()) {
            return vn.sep490.backend.dto.response.EnrollmentContextResponse.builder()
                .registrations(java.util.Collections.emptyList())
                .build();
        }

        EnrollmentResponse firstPrefill = summaries.get(0).existingEnrollment();
        return vn.sep490.backend.dto.response.EnrollmentContextResponse.builder()
            .targetCourseId(summaries.get(0).courseId())
            .targetClassType(summaries.get(0).category())
            .prefillData(firstPrefill)
            .existingEnrollment(firstPrefill)
            .registrations(summaries)
            .build();
    }

    @Override
    public java.util.List<EnrollmentResponse> getMyEnrollment(Integer userId) {
        return enrollmentRepository.findByLearner_UserId(userId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    private EnrollmentResponse mapToResponse(Enrollment e) {
        java.text.SimpleDateFormat sdf = new java.text.SimpleDateFormat("yyyy-MM-dd");
        
        LearnerProfile learnerProfile = learnerProfileRepository.findByUser_UserId(e.getLearner().getUserId()).orElse(null);
        
        return new EnrollmentResponse(
                e.getEnrollmentId(),
                e.getCourse() != null ? e.getCourse().getCourseId() : null,
                e.getCourse() != null ? e.getCourse().getName() : null,
                e.getCategory(),
                e.getProfileStatus() != null ? e.getProfileStatus().name() : null,
                e.getMedicalStatus(),
                e.getMedicalExamDate() != null ? sdf.format(e.getMedicalExamDate()) : null,
                e.isRequestTheoryExemption(),
                e.getLegalSnapshot(),
                e.getEnrollmentId(), // masterProfileId is now just enrollmentId
                e.getVersion(),
                e.getImageQualityFlag(),
                e.getCreatedAt(),
                learnerProfile != null && learnerProfile.getCccdFrontEnc() != null && !learnerProfile.getCccdFrontEnc().isEmpty(),
                learnerProfile != null && learnerProfile.getCccdBackEnc() != null && !learnerProfile.getCccdBackEnc().isEmpty(),
                learnerProfile != null && learnerProfile.getVneidImgEnc() != null && !learnerProfile.getVneidImgEnc().isEmpty(),
                e.getGplxImgEnc() != null && !e.getGplxImgEnc().isEmpty(),
                learnerProfile != null && learnerProfile.getSignatureImgEnc() != null && !learnerProfile.getSignatureImgEnc().isEmpty(),
                e.getRejectionReason()
        );
    }

    private String generateSha256(String data) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("SHA-256 algorithm not found", e);
        }
    }

    @Override
    @org.springframework.transaction.annotation.Transactional
    public EnrollmentResponse updateMedicalExamDate(Integer enrollmentId, java.util.Date medicalExamDate, Integer userId) {
        Enrollment enrollment = enrollmentRepository.findById(Long.valueOf(enrollmentId))
                .orElseThrow(() -> new vn.sep490.backend.exception.AppException(vn.sep490.backend.exception.ErrorCode.COURSE_NOT_FOUND)); 
        
        if (enrollment.getLearner() == null || enrollment.getLearner().getUserId() != userId) {
            throw new vn.sep490.backend.exception.AppException(vn.sep490.backend.exception.ErrorCode.UNAUTHORIZED);
        }

        enrollment.setMedicalExamDate(medicalExamDate);
        if (medicalExamDate != null) {
            enrollment.setMedicalStatus("MEDICAL_VALID");
        }
        
        return mapToResponse(enrollment);
    }

    @Override
    public String getMyImage(Integer userId, String type) {
        LearnerProfile learnerProfile = learnerProfileRepository.findByUser_UserId(userId).orElse(null);
        if (learnerProfile == null) return null;

        String filePath = null;
        switch (type) {
            case "vneidImgEnc" -> filePath = learnerProfile.getVneidImgEnc();
            case "cccdFrontEnc" -> filePath = learnerProfile.getCccdFrontEnc();
            case "cccdBackEnc" -> filePath = learnerProfile.getCccdBackEnc();
            case "signatureImgEnc" -> filePath = learnerProfile.getSignatureImgEnc();
            case "gplxImgEnc" -> {
                java.util.List<Enrollment> enrollments = enrollmentRepository.findByLearner_UserId(userId);
                for (Enrollment e : enrollments) {
                    if (e.getGplxImgEnc() != null && !e.getGplxImgEnc().isBlank() && !"***".equals(e.getGplxImgEnc())) {
                        filePath = e.getGplxImgEnc();
                        break;
                    }
                }
            }
        }

        if (filePath == null || filePath.isBlank() || "***".equals(filePath)) return null;

        return aesEncryptionUtil.decryptAndLoadFile(filePath);
    }
}
