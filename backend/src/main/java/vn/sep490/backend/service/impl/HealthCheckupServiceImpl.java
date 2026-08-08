// d:\SE_GRA_ELE\drivehub\backend\src\main\java\vn\sep490\backend\service\impl\HealthCheckupServiceImpl.java
package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.BulkUpdateMedicalStatusRequest;
import vn.sep490.backend.dto.response.HealthCheckupLearnerResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.entity.Enrollment;
import vn.sep490.backend.entity.MedicalStatusAuditLog;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.repository.EnrollmentRepository;
import vn.sep490.backend.repository.MedicalStatusAuditLogRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.service.HealthCheckupService;

import java.text.SimpleDateFormat;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.regex.Pattern;
import org.springframework.data.domain.Sort;

@Slf4j
@Service
@RequiredArgsConstructor
public class HealthCheckupServiceImpl implements HealthCheckupService {

    private static final int MAX_DAYS = 90;
    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[a-zA-Z0-9._%+\\-]+@[a-zA-Z0-9.\\-]+\\.[a-zA-Z]{2,}$");
    /**
     * UC-60 BR-05: Phone number must be exactly 10 digits and start with '0'.
     * Examples: 0901234567 ✓ | 0123456789 ✓ | 01234567890 ✗ | +84901234567 ✗
     */
    private static final Pattern PHONE_PATTERN = Pattern.compile("^0\\d{9}$");
    private static final Pattern ALL_DIGITS = Pattern.compile("^\\d+$");

    /** Locked medical status — UC-61 BR-04 */
    private static final String EXAM_SCHEDULED_STATUS = "EXAM_SCHEDULED";

    private final EnrollmentRepository enrollmentRepository;
    private final MedicalStatusAuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    /**
     * In-memory idempotency cache (5-second TTL).
     * In production this should be Redis; here we simulate it with a time-bounded map.
     */
    private final Map<String, Long> idempotencyCache = new java.util.concurrent.ConcurrentHashMap<>();

    // ─── UC-59 ────────────────────────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public PageResponse<HealthCheckupLearnerResponse> searchByDateRange(
            String fromDate, String toDate, int page, int size) {

        Date from = parseDate(fromDate);
        Date to = parseDate(toDate);

        // BR-01: fromDate <= toDate
        if (from.after(to)) {
            throw new AppException(ErrorCode.MEDICAL_FROM_DATE_AFTER_TO_DATE);
        }

        // BR-02: max 90 days
        long diffMs = to.getTime() - from.getTime();
        long diffDays = diffMs / (1000L * 60 * 60 * 24);
        if (diffDays > MAX_DAYS) {
            throw new AppException(ErrorCode.MEDICAL_DATE_RANGE_EXCEEDED);
        }

        Pageable pageable = PageRequest.of(page, size,
                Sort.by(Sort.Direction.ASC, "medicalExamDate", "enrollmentId"));
        Page<Enrollment> resultPage = enrollmentRepository.findByMedicalExamDateBetween(from, to, pageable);

        PageResponse<HealthCheckupLearnerResponse> response = new PageResponse<>();
        response.pageNumber = resultPage.getNumber();
        response.pageSize = resultPage.getSize();
        response.totalPages = resultPage.getTotalPages();
        response.totalElements = resultPage.getTotalElements();
        response.data = resultPage.getContent().stream()
                .map(this::toResponse)
                .toList();
        return response;
    }

    // ─── UC-60 ────────────────────────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public List<HealthCheckupLearnerResponse> searchByEmailOrPhone(String keyword) {
        // BR-03: auto trim
        String trimmed = (keyword == null) ? "" : keyword.trim();

        if (trimmed.isEmpty()) {
            throw new AppException(ErrorCode.MEDICAL_SEARCH_KEYWORD_INVALID);
        }

        // UC-60: Validate format — email if contains '@', phone if all digits, else invalid
        boolean hasAt = trimmed.contains("@");
        boolean allDigits = ALL_DIGITS.matcher(trimmed).matches();

        if (hasAt) {
            // Must be valid email format
            if (!EMAIL_PATTERN.matcher(trimmed).matches()) {
                throw new AppException(ErrorCode.MEDICAL_SEARCH_KEYWORD_INVALID);
            }
        } else if (allDigits) {
            // UC-60 BR-05: Must be exactly 10 digits starting with '0'
            if (!PHONE_PATTERN.matcher(trimmed).matches()) {
                throw new AppException(ErrorCode.MEDICAL_SEARCH_KEYWORD_INVALID);
            }
        } else {
            // Neither valid email format nor all-digit phone — invalid
            throw new AppException(ErrorCode.MEDICAL_SEARCH_KEYWORD_INVALID);
        }

        return enrollmentRepository.findByEmailOrPhone(trimmed).stream()
                .map(this::toResponse)
                .toList();
    }

    // ─── UC-61 ────────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public void bulkUpdateMedicalStatus(BulkUpdateMedicalStatusRequest request, Integer managerId) {

        // ── Idempotency check (5-second window) ────────────────────────────────
        String key = request.idempotencyKey();
        long now = System.currentTimeMillis();
        Long previousTime = idempotencyCache.get(key);
        if (previousTime != null && (now - previousTime) < 5_000L) {
            // Silent 200 — duplicate within 5 sec window
            log.info("Idempotent duplicate request ignored: key={}", key);
            return;
        }
        idempotencyCache.put(key, now);

        // Clean up stale entries periodically
        idempotencyCache.entrySet().removeIf(e -> (now - e.getValue()) > 10_000L);

        // ── Fetch manager ──────────────────────────────────────────────────────
        User manager = userRepository.findById(managerId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        // ── Process each update ────────────────────────────────────────────────
        List<String> conflicts = new ArrayList<>();

        for (BulkUpdateMedicalStatusRequest.StatusUpdateItem item : request.updates()) {
            Enrollment enrollment = enrollmentRepository.findByIdWithDetails(item.enrollmentId())
                    .orElseThrow(() -> new AppException(ErrorCode.ENROLLMENT_NOT_FOUND));

            // BR-04 State Guard: EXAM_SCHEDULED is locked
            if (EXAM_SCHEDULED_STATUS.equals(enrollment.getMedicalStatus())) {
                throw new AppException(ErrorCode.MEDICAL_STATUS_LOCKED);
            }

            // Optimistic Locking: compare updatedAt
            LocalDateTime dbUpdatedAt = enrollment.getUpdatedAt();
            if (dbUpdatedAt != null && item.updatedAt() != null
                    && item.updatedAt().isBefore(dbUpdatedAt)) {
                String learnerName = enrollment.getLearner().getFullName();
                conflicts.add(learnerName != null ? learnerName : enrollment.getEnrollmentId().toString());
                continue; // collect all conflicts, report first one
            }

            String oldStatus = enrollment.getMedicalStatus();
            enrollment.setMedicalStatus(item.newStatus());
            enrollmentRepository.save(enrollment);

            // ── BR-06 Audit log ────────────────────────────────────────────────
            auditLogRepository.save(MedicalStatusAuditLog.builder()
                    .enrollment(enrollment)
                    .manager(manager)
                    .statusFrom(oldStatus)
                    .statusTo(item.newStatus())
                    .changedAt(LocalDateTime.now())
                    .idempotencyKey(key)
                    .build());

            // ── Async notification (via simple log — in production use MQ) ─────
            if ("VERIFIED".equals(item.newStatus())) {
                String learnerEmail = enrollment.getLearner().getEmail();
                log.info("[NOTIFICATION] Dispatching VERIFIED notification to learner: {}", learnerEmail);
                // TODO: Push to RabbitMQ/Kafka topic "medical.verified"
                // eventPublisher.publishEvent(new MedicalVerifiedEvent(learnerEmail));
            }
        }

        // ── Report conflicts (throw on first) ──────────────────────────────────
        if (!conflicts.isEmpty()) {
            String firstConflict = conflicts.get(0);
            log.warn("Optimistic lock conflict for learner: {}", firstConflict);
            throw new AppException(ErrorCode.MEDICAL_CONCURRENCY_CONFLICT);
        }
    }

    // ─── Private helpers ──────────────────────────────────────────────────────

    private HealthCheckupLearnerResponse toResponse(Enrollment e) {
        var user = e.getLearner();
        var course = e.getCourse();

        String medicalExamDateStr = null;
        if (e.getMedicalExamDate() != null) {
            medicalExamDateStr = new SimpleDateFormat("yyyy-MM-dd").format(e.getMedicalExamDate());
        }

        return new HealthCheckupLearnerResponse(
                e.getEnrollmentId(),
                user.getUserId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                null,
                e.getCategory() != null ? e.getCategory().name() : null,
                medicalExamDateStr,
                e.getMedicalStatus(),
                course != null ? course.getCourseId() : null,
                course != null ? course.getName() : null,
                e.getUpdatedAt(),
                user.getAvatarUrl()
        );
    }

    private Date parseDate(String dateStr) {
        try {
            return new SimpleDateFormat("yyyy-MM-dd").parse(dateStr);
        } catch (Exception ex) {
            throw new AppException(ErrorCode.INVALID_REQUEST);
        }
    }
}
