package vn.sep490.backend.service.impl;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.SalaryPolicyRequest;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.SalaryPolicyResponse;
import vn.sep490.backend.entity.Course;
import vn.sep490.backend.entity.InstructorSalaryConfig;
import vn.sep490.backend.entity.SalaryConfigCommission;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.repository.CourseRepository;
import vn.sep490.backend.repository.InstructorSalaryConfigRepository;
import vn.sep490.backend.repository.SalaryConfigCommissionRepository;
import vn.sep490.backend.service.SalaryPolicyService;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class SalaryPolicyServiceImpl implements SalaryPolicyService {

    CourseRepository courseRepository;
    InstructorSalaryConfigRepository salaryConfigRepository;
    SalaryConfigCommissionRepository commissionRepository;

    @Override
    @Transactional
    @PreAuthorize("hasRole('MANAGER')")
    public SalaryPolicyResponse configure(SalaryPolicyRequest request) {
        // Validate required fields
        if (request.getCourseId() == null) {
            throw new AppException(ErrorCode.INVALID_REQUEST);
        }
        if (request.getEffectiveFrom() == null) {
            throw new AppException(ErrorCode.INVALID_REQUEST);
        }

        // Validate values >= 0 (BR-51)
        if (request.getBaseSlotRate() != null && request.getBaseSlotRate().compareTo(BigDecimal.ZERO) < 0) {
            throw new AppException(ErrorCode.INVALID_REQUEST);
        }
        if (request.getPrivateVehicleSlotRate() != null && request.getPrivateVehicleSlotRate().compareTo(BigDecimal.ZERO) < 0) {
            throw new AppException(ErrorCode.INVALID_REQUEST);
        }
        if (request.getDatCompletionBonus() != null && request.getDatCompletionBonus().compareTo(BigDecimal.ZERO) < 0) {
            throw new AppException(ErrorCode.INVALID_REQUEST);
        }
        if (request.getPrivateVehicleDatBonus() != null && request.getPrivateVehicleDatBonus().compareTo(BigDecimal.ZERO) < 0) {
            throw new AppException(ErrorCode.INVALID_REQUEST);
        }
        if (request.getCommissionAmount() != null && request.getCommissionAmount().compareTo(BigDecimal.ZERO) < 0) {
            throw new AppException(ErrorCode.INVALID_REQUEST);
        }

        // Get course (BR-63: course must exist)
        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new AppException(ErrorCode.COURSE_NOT_FOUND));

        // Save InstructorSalaryConfig (xe trung tâm + xe cá nhân + thưởng DAT)
        InstructorSalaryConfig salaryConfig = InstructorSalaryConfig.builder()
                .course(course)
                .baseSlotRate(request.getBaseSlotRate() != null ? request.getBaseSlotRate() : BigDecimal.ZERO)
                .privateVehicleSlotRate(request.getPrivateVehicleSlotRate() != null ? request.getPrivateVehicleSlotRate() : BigDecimal.ZERO)
                .datCompletionBonus(request.getDatCompletionBonus() != null ? request.getDatCompletionBonus() : BigDecimal.ZERO)
                .privateVehicleDatBonus(request.getPrivateVehicleDatBonus() != null ? request.getPrivateVehicleDatBonus() : BigDecimal.ZERO)
                .effectiveFrom(request.getEffectiveFrom())
                .build();
        salaryConfig.setIsActive(true);
        InstructorSalaryConfig savedConfig = salaryConfigRepository.save(salaryConfig);

        // Upsert SalaryConfigCommission (tránh duplicate cùng course+ngày)
        SalaryConfigCommission commission = commissionRepository
                .findByCourse_CourseIdAndEffectiveFrom(course.getCourseId(), request.getEffectiveFrom())
                .orElse(null);
        if (commission == null) {
            commission = SalaryConfigCommission.builder()
                    .course(course)
                    .commissionAmount(request.getCommissionAmount() != null ? request.getCommissionAmount() : BigDecimal.ZERO)
                    .effectiveFrom(request.getEffectiveFrom())
                    .build();
            commission.setIsActive(true);
        } else {
            commission.setCommissionAmount(request.getCommissionAmount() != null ? request.getCommissionAmount() : BigDecimal.ZERO);
        }
        SalaryConfigCommission savedCommission = commissionRepository.save(commission);

        log.info("Salary policy configured for course [{}]: baseSlotRate={}, datBonus={}, privateVehicleDatBonus={}, commission={}, effectiveFrom={}",
                course.getName(), savedConfig.getBaseSlotRate(), savedConfig.getDatCompletionBonus(),
                savedConfig.getPrivateVehicleDatBonus(), savedCommission.getCommissionAmount(), savedConfig.getEffectiveFrom());

        return buildResponse(savedConfig, savedCommission, course);
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('MANAGER')")
    public PageResponse<SalaryPolicyResponse> getAll(Long courseId, Pageable pageable) {
        Page<InstructorSalaryConfig> page;
        if (courseId != null) {
            page = salaryConfigRepository.findByCourse_CourseIdAndIsActiveTrue(courseId, pageable);
        } else {
            page = salaryConfigRepository.findByIsActiveTrue(pageable);
        }

        List<SalaryPolicyResponse> data = page.getContent().stream()
                .map(config -> {
                    SalaryConfigCommission commission = commissionRepository
                            .findFirstByCourse_CourseIdAndEffectiveFromLessThanEqualOrderByEffectiveFromDesc(
                                    config.getCourse().getCourseId(), config.getEffectiveFrom())
                            .orElse(null);
                    return buildResponse(config, commission, config.getCourse());
                })
                .collect(Collectors.toList());

        PageResponse<SalaryPolicyResponse> response = new PageResponse<>();
        response.setPageNumber(page.getNumber() + 1);
        response.setPageSize(page.getSize());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setData(data);
        return response;
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('MANAGER')")
    public SalaryPolicyResponse getLatestByCourse(Long courseId) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new AppException(ErrorCode.COURSE_NOT_FOUND));

        LocalDate today = LocalDate.now();

        InstructorSalaryConfig config = salaryConfigRepository
                .findFirstByCourse_CourseIdAndEffectiveFromLessThanEqualOrderByEffectiveFromDesc(courseId, today)
                .orElse(null);

        SalaryConfigCommission commission = commissionRepository
                .findFirstByCourse_CourseIdAndEffectiveFromLessThanEqualOrderByEffectiveFromDesc(courseId, today)
                .orElse(null);

        if (config == null && commission == null) {
            // Return empty policy for this course
            return SalaryPolicyResponse.builder()
                    .courseId(courseId)
                    .courseName(course.getName())
                    .baseSlotRate(BigDecimal.ZERO)
                    .privateVehicleSlotRate(BigDecimal.ZERO)
                    .datCompletionBonus(BigDecimal.ZERO)
                    .commissionAmount(BigDecimal.ZERO)
                    .build();
        }

        return buildResponse(config, commission, course);
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('MANAGER')")
    public void delete(Long id) {
        InstructorSalaryConfig config = salaryConfigRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.INVALID_REQUEST));
        // Xóa cả commission cùng course + effectiveFrom
        commissionRepository.deleteByCourse_CourseIdAndEffectiveFrom(
                config.getCourse().getCourseId(), config.getEffectiveFrom());
        salaryConfigRepository.delete(config);
        log.info("Deleted InstructorSalaryConfig id={} and its commission for course {} effectiveFrom={}",
                id, config.getCourse().getCourseId(), config.getEffectiveFrom());
    }

    // ─── Helpers ────────────────────────────────────────────────────────────────

    private SalaryPolicyResponse buildResponse(InstructorSalaryConfig config,
                                               SalaryConfigCommission commission,
                                               Course course) {
        return SalaryPolicyResponse.builder()
                .id(config != null ? config.getInstructorSalaryConfigId() : null)
                .courseId(course.getCourseId())
                .courseName(course.getName())
                .baseSlotRate(config != null ? config.getBaseSlotRate() : BigDecimal.ZERO)
                .privateVehicleSlotRate(config != null ? config.getPrivateVehicleSlotRate() : BigDecimal.ZERO)
                .datCompletionBonus(config != null ? config.getDatCompletionBonus() : BigDecimal.ZERO)
                .privateVehicleDatBonus(config != null ? config.getPrivateVehicleDatBonus() : BigDecimal.ZERO)
                .commissionAmount(commission != null ? commission.getCommissionAmount() : BigDecimal.ZERO)
                .effectiveFrom(config != null ? config.getEffectiveFrom() : null)
                .createdAt(config != null ? config.getCreatedAt() : null)
                .createdBy(config != null ? config.getCreatedBy() : null)
                .updatedAt(config != null ? config.getUpdatedAt() : null)
                .build();
    }
}
