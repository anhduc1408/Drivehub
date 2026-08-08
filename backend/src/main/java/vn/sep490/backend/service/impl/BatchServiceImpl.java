package vn.sep490.backend.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.BatchLearnerRequest;
import vn.sep490.backend.dto.request.BatchLockRequest;
import vn.sep490.backend.dto.request.BatchRequest;
import vn.sep490.backend.dto.request.BatchReviewRequest;
import vn.sep490.backend.dto.response.BatchResponse;

import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import vn.sep490.backend.dto.response.LearnerSearchResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.entity.*;
import vn.sep490.backend.enums.*;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.BatchMapper;
import vn.sep490.backend.repository.*;
import vn.sep490.backend.service.BatchService;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.text.SimpleDateFormat;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class BatchServiceImpl implements BatchService {

    BatchRepository batchRepository;
    BatchUpdateRequestRepository updateRequestRepository;
    CourseRepository courseRepository;
    ExamLocationRepository examLocationRepository;
    EnrollmentRepository enrollmentRepository;
    LearnerProfileRepository learnerProfileRepository;
    BatchMapper batchMapper;

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper()
            .registerModule(new JavaTimeModule())
            .configure(com.fasterxml.jackson.databind.DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

    // ═══════════════════════════════════════════════════════════════════
    // UC-07: Request Class Creation
    // ═══════════════════════════════════════════════════════════════════

    @Override
    @Transactional
    public BatchResponse createBatch(BatchRequest request) {
        // BR-1: trim + uniqueness
        String trimmedName = request.name().trim();
        if (batchRepository.existsByNameIgnoreCaseAndIsActiveTrue(trimmedName)) {
            throw new AppException(ErrorCode.BATCH_NAME_DUPLICATED);
        }

        boolean isDraft = "DRAFTING".equals(request.status());

        // BR-4: date validation
        if (!isDraft || (request.startDate() != null && request.endDate() != null)) {
            validateDateRange(request.startDate(), request.endDate());
        }

        Course course = null;
        if (request.courseId() != null) {
            course = courseRepository.findById(request.courseId())
                    .orElseThrow(() -> new AppException(ErrorCode.COURSE_NOT_FOUND));
            if (course.getStatus() != CourseStatus.PUBLISHED) {
                throw new AppException(ErrorCode.BATCH_COURSE_NOT_ACTIVE);
            }
        }

        ExamLocation examLocation = null;
        if (request.examLocationId() != null) {
            examLocation = examLocationRepository.findById(request.examLocationId())
                    .orElseThrow(() -> new AppException(ErrorCode.EXAM_LOCATION_NOT_FOUND));
            if (examLocation.getStatus() != ExamLocationStatus.ACTIVE) {
                throw new AppException(ErrorCode.BATCH_EXAM_LOCATION_NOT_ACTIVE);
            }
        }

        if (!isDraft) {
            if (course == null) throw new AppException(ErrorCode.COURSE_NOT_FOUND);
            if (examLocation == null) throw new AppException(ErrorCode.EXAM_LOCATION_NOT_FOUND);
            if (request.capacity() == null) throw new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION); // Could add specific code, but general is fine for validation
            if (request.startDate() == null || request.endDate() == null) throw new AppException(ErrorCode.BATCH_INVALID_DATE_RANGE);
        }

        // BR-8: determine status
        BatchStatus status = isDraft ? BatchStatus.DRAFTING : BatchStatus.PENDING_APPROVAL;

        Batch batch = Batch.builder()
                .name(trimmedName)
                .course(course)
                .examLocation(examLocation)
                .maxLearners(request.capacity())
                .currentLearners(0)
                .startDate(request.startDate())
                .endDate(request.endDate())
                .note(request.note() != null ? request.note().trim() : null)
                .status(status)
                .build();

        batch = batchRepository.save(batch);

        // TODO: If PENDING_APPROVAL, dispatch notification to Owner (BR-9/BR-33)
        if (status == BatchStatus.PENDING_APPROVAL) {
            log.info("Batch {} created with PENDING_APPROVAL, notification to Owner should be dispatched.", batch.getBatchId());
        }

        return batchMapper.toResponse(batch);
    }

    // ═══════════════════════════════════════════════════════════════════
    // UC-08: View and Manage Class List
    // ═══════════════════════════════════════════════════════════════════

    @Override
    @Transactional(readOnly = true)
    public PageResponse<BatchResponse> getBatches(Pageable pageable, String search, String status, Long courseId, Boolean hasPendingUpdate) {
        String actorId = getCurrentUserId();
        BatchStatus batchStatus = status != null && !status.isEmpty() ? BatchStatus.valueOf(status) : null;

        Page<Batch> page = batchRepository.findBatchesWithIsolation(
                actorId, search, batchStatus, courseId, hasPendingUpdate, pageable);

        return toPageResponse(page);
    }

    @Override
    @Transactional(readOnly = true)
    public BatchResponse getBatchById(Long batchId) {
        Batch batch = findBatchOrThrow(batchId);
        return batchMapper.toResponse(batch);
    }

    @Override
    @Transactional
    public void deleteDraft(Long batchId) {
        Batch batch = findBatchOrThrow(batchId);
        String actorId = getCurrentUserId();

        // BR-4: Must be DRAFTING and owned by actor
        if (batch.getStatus() != BatchStatus.DRAFTING) {
            throw new AppException(ErrorCode.BATCH_INVALID_STATUS);
        }
        if (!actorId.equals(batch.getCreatedBy())) {
            throw new AppException(ErrorCode.BATCH_NOT_OWNER);
        }

        batchRepository.delete(batch);
    }

    // ═══════════════════════════════════════════════════════════════════
    // UC-07 Alt-3: Recall Approval
    // ═══════════════════════════════════════════════════════════════════

    @Override
    @Transactional
    public void cancelApproval(Long batchId) {
        Batch batch = findBatchOrThrow(batchId);

        if (batch.getStatus() != BatchStatus.PENDING_APPROVAL) {
            throw new AppException(ErrorCode.BATCH_INVALID_STATUS);
        }

        // BR-10: Optimistic locking handled by @Version on save
        batch.setStatus(BatchStatus.DRAFTING);
        batchRepository.save(batch);

        // TODO: BR-9/BR-33 — cancel pending notification to Owner, dispatch recall notification
        log.info("Batch {} approval recalled by Manager", batchId);
    }

    // ═══════════════════════════════════════════════════════════════════
    // UC-09: Request Class Metadata Update
    // ═══════════════════════════════════════════════════════════════════

    @Override
    @Transactional
    public BatchResponse updateBatchMetadata(Long batchId, BatchRequest request) {
        Batch batch = findBatchOrThrow(batchId);

        // PRE-2: Must be OPEN
        if (batch.getStatus() != BatchStatus.OPEN) {
            throw new AppException(ErrorCode.BATCH_INVALID_STATUS);
        }

        // BR-3 (BR-39): Check no pending update request
        if (updateRequestRepository.existsByBatch_BatchIdAndStatus(batchId, BatchUpdateRequestStatus.PENDING)) {
            throw new AppException(ErrorCode.BATCH_PENDING_UPDATE_EXISTS);
        }

        // Validate fields
        String trimmedName = request.name().trim();
        if (batchRepository.existsByNameIgnoreCaseAndBatchIdNotAndIsActiveTrue(trimmedName, batchId)) {
            throw new AppException(ErrorCode.BATCH_NAME_DUPLICATED);
        }

        validateDateRange(request.startDate(), request.endDate());

        // BR-6: capacity >= currentLearners
        if (request.capacity() < batch.getCurrentLearners()) {
            throw new AppException(ErrorCode.BATCH_CAPACITY_BELOW_CURRENT);
        }

        // Serialize payload to JSON (BR-1/BR-37)
        String payloadJson;
        try {
            payloadJson = OBJECT_MAPPER.writeValueAsString(request);
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize batch update payload", e);
            throw new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION);
        }

        // BR-2 (BR-38): Classes.status remains OPEN, persist to shadow table
        BatchUpdateRequest updateRequest = BatchUpdateRequest.builder()
                .batch(batch)
                .payloadJson(payloadJson)
                .status(BatchUpdateRequestStatus.PENDING)
                .build();
        updateRequestRepository.save(updateRequest);

        // TODO: Dispatch notification to Owner
        log.info("Batch {} metadata update request created", batchId);

        return batchMapper.toResponse(batch);
    }

    @Override
    @Transactional
    public void cancelUpdateRequest(Long batchId) {
        BatchUpdateRequest updateRequest = updateRequestRepository
                .findByBatch_BatchIdAndStatus(batchId, BatchUpdateRequestStatus.PENDING)
                .orElseThrow(() -> new AppException(ErrorCode.BATCH_INVALID_STATUS));

        updateRequest.setStatus(BatchUpdateRequestStatus.CANCELED);
        updateRequestRepository.save(updateRequest);

        // TODO: BR-4/BR-40 — cancel pending notification, dispatch recall notification
        log.info("Batch {} update request canceled", batchId);
    }

    // ═══════════════════════════════════════════════════════════════════
    // UC-10: Update Class Learners
    // ═══════════════════════════════════════════════════════════════════

    @Override
    @Transactional
    public BatchResponse addLearners(Long batchId, BatchLearnerRequest request) {
        // BR-2 (BR-42): Pessimistic lock
        Batch batch = batchRepository.findByIdWithPessimisticLock(batchId)
                .orElseThrow(() -> new AppException(ErrorCode.BATCH_NOT_FOUND));

        if (batch.getStatus() != BatchStatus.OPEN) {
            throw new AppException(ErrorCode.BATCH_INVALID_STATUS);
        }

        List<Enrollment> learners = enrollmentRepository.findAllById(request.learnerCourseIds());

        // Validate capacity
        int newTotal = batch.getCurrentLearners() + learners.size();
        if (newTotal > batch.getMaxLearners()) {
            throw new AppException(ErrorCode.BATCH_CAPACITY_EXCEEDED);
        }

        // Validate eligibility and assign batch FK
        for (Enrollment lc : learners) {
            // BR-1 (BR-32): Eligibility gates
            validateLearnerEligibility(lc, batch);
            // Assign batch FK → marks learner as "assigned"
            lc.setBatch(batch);
            enrollmentRepository.save(lc);
        }

        // Update counter atomically
        batch.setCurrentLearners(newTotal);
        batchRepository.save(batch);

        return batchMapper.toResponse(batch);
    }

    @Override
    @Transactional
    public BatchResponse removeLearner(Long batchId, Long learnerCourseId) {
        // Pessimistic lock
        Batch batch = batchRepository.findByIdWithPessimisticLock(batchId)
                .orElseThrow(() -> new AppException(ErrorCode.BATCH_NOT_FOUND));

        if (batch.getStatus() != BatchStatus.OPEN) {
            throw new AppException(ErrorCode.BATCH_INVALID_STATUS);
        }

        Enrollment lc = enrollmentRepository.findById(learnerCourseId)
                .orElseThrow(() -> new AppException(ErrorCode.BATCH_LEARNER_NOT_ELIGIBLE));

        // Nullify batch FK → return learner to unassigned pool
        lc.setBatch(null);
        enrollmentRepository.save(lc);

        // Decrement counter
        batch.setCurrentLearners(Math.max(0, batch.getCurrentLearners() - 1));
        batchRepository.save(batch);

        return batchMapper.toResponse(batch);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<LearnerSearchResponse> getEligibleLearners(Long batchId, Pageable pageable, String search) {
        Batch batch = findBatchOrThrow(batchId);

        // BR-1 (BR-32): Use dedicated JPQL query with all 4 eligibility gates:
        // (1) APPROVED_IDENTITY, (2) course match, (3) batch IS NULL, (4) ACTIVE
        String searchParam = (search != null && !search.isBlank()) ? search.trim() : null;
        List<Enrollment> eligible = enrollmentRepository
                .findEligibleLearnersForBatch(batch.getCourse().getCourseId(), searchParam);

        List<LearnerSearchResponse> mapped = eligible.stream()
                .map(lc -> {
                    User user = lc.getLearner();
                    return new LearnerSearchResponse(
                        user.getUserId(),
                        user.getFullName(),
                        user.getEmail(),
                        user.getPhone(),
                        user.getAvatarUrl(),
                        lc.getEnrollmentId(),
                        lc.getCourse().getCourseId(),
                        lc.getCourse().getName()
                    );
                })
                .toList();

        // Manual pagination (eligible list is already filtered by DB)
        int start = (int) pageable.getOffset();
        int end = Math.min(start + pageable.getPageSize(), mapped.size());
        List<LearnerSearchResponse> pageData = start < mapped.size() ? mapped.subList(start, end) : List.of();

        PageResponse<LearnerSearchResponse> response = new PageResponse<>();
        response.setData(pageData);
        response.setTotalElements(mapped.size());
        response.setTotalPages((int) Math.ceil((double) mapped.size() / pageable.getPageSize()));
        response.setPageNumber(pageable.getPageNumber() + 1);
        response.setPageSize(pageable.getPageSize());
        return response;
    }

    @Override
    public List<LearnerSearchResponse> getBatchLearners(Long batchId) {
        Batch batch = findBatchOrThrow(batchId);
        // Only return ACTIVE enrollments
        return batch.getEnrollments().stream()
                .filter(e -> e.getLearningStatus() == vn.sep490.backend.enums.LearnerCourseStatus.ACTIVE)
                .map(e -> {
                    vn.sep490.backend.entity.User u = e.getLearner();
                    return new LearnerSearchResponse(
                            u.getUserId(),
                            u.getFullName(),
                            u.getEmail(),
                            u.getPhone(),
                            u.getAvatarUrl(),
                            e.getEnrollmentId(),
                            e.getCourse().getCourseId(),
                            e.getCourse().getName()
                    );
                })
                .toList();
    }

    @Override
    public byte[] exportBatchLearnersToExcel(Long batchId) {
        Batch batch = findBatchOrThrow(batchId);
        List<Enrollment> enrollments = batch.getEnrollments().stream()
                .filter(e -> e.getLearningStatus() == vn.sep490.backend.enums.LearnerCourseStatus.ACTIVE)
                .toList();

        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Danh sach hoc vien");

            // Header row
            Row headerRow = sheet.createRow(0);
            headerRow.createCell(0).setCellValue("Họ và tên");
            headerRow.createCell(1).setCellValue("Ngày sinh");
            headerRow.createCell(2).setCellValue("Số CCCD");
            headerRow.createCell(3).setCellValue("Nơi thường trú");

            SimpleDateFormat sdf = new SimpleDateFormat("dd/MM/yyyy");

            int rowIdx = 1;
            for (Enrollment e : enrollments) {
                vn.sep490.backend.entity.User u = e.getLearner();
                vn.sep490.backend.entity.LearnerProfile profile = learnerProfileRepository.findByUser_UserId(u.getUserId()).orElse(null);
                
                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(u.getFullName() != null ? u.getFullName() : "");
                row.createCell(1).setCellValue(u.getDob() != null ? sdf.format(u.getDob()) : "");
                
                String cccd = "";
                if (profile != null && profile.getCccdNumber() != null) {
                    cccd = profile.getCccdNumber();
                }
                row.createCell(2).setCellValue(cccd);
                row.createCell(3).setCellValue(u.getAddress() != null ? u.getAddress() : "");
            }

            workbook.write(out);
            return out.toByteArray();
        } catch (Throwable e) {
            log.error("Error exporting excel", e);
            try {
                java.io.StringWriter sw = new java.io.StringWriter();
                e.printStackTrace(new java.io.PrintWriter(sw));
                java.nio.file.Files.write(java.nio.file.Paths.get("ERROR_LOG.txt"), sw.toString().getBytes());
            } catch (Exception ignored) {}
            throw new RuntimeException("Export Error: " + e.getMessage(), e);
        }
    }

    // ═══════════════════════════════════════════════════════════════════
    // UC-11: Lock Class
    // ═══════════════════════════════════════════════════════════════════

    @Override
    @Transactional
    public BatchResponse lockBatch(Long batchId, BatchLockRequest request) {
        Batch batch = findBatchOrThrow(batchId);

        // PRE-2: Must be OPEN
        if (batch.getStatus() != BatchStatus.OPEN) {
            throw new AppException(ErrorCode.BATCH_INVALID_STATUS);
        }

        // BR-1 (BR-44): exam_location_id must not be null
        if (batch.getExamLocation() == null) {
            throw new AppException(ErrorCode.BATCH_LOCK_MISSING_EXAM_LOCATION);
        }

        // BR-4: confirm string must match class_name (case-sensitive)
        if (!batch.getName().equals(request.confirmName())) {
            throw new AppException(ErrorCode.BATCH_LOCK_CONFIRM_MISMATCH);
        }

        // BR-2 (BR-45): Optimistic locking check
        if (!batch.getVersion().equals(request.version())) {
            throw new AppException(ErrorCode.BATCH_VERSION_MISMATCH);
        }

        // BR-3 (BR-43): Lock — point of no return
        batch.setStatus(BatchStatus.LOCKED);
        batchRepository.save(batch);

        // POST-02: Batch update enrolled learners' profile_status to READY_FOR_CLASS
        List<Enrollment> enrolledLearners = enrollmentRepository
                .findByBatch_BatchIdAndLearningStatus(batchId, LearnerCourseStatus.ACTIVE);
        for (Enrollment lc : enrolledLearners) {
            lc.setProfileStatus(ProfileStatus.READY_FOR_CLASS);
            enrollmentRepository.save(lc);
        }

        // TODO: POST-03: Dispatch Email + In-app notifications to all enrolled learners
        log.info("Batch {} locked successfully, {} learners updated to READY_FOR_CLASS",
                batchId, enrolledLearners.size());

        return batchMapper.toResponse(batch);
    }

    // ═══════════════════════════════════════════════════════════════════
    // UC-12: Process Class Approvals
    // ═══════════════════════════════════════════════════════════════════

    @Override
    @Transactional(readOnly = true)
    public PageResponse<BatchResponse> getPendingApprovals(Pageable pageable, String type) {
        if ("UPDATE_METADATA".equals(type)) {
            // Return batches that have pending update requests
            Page<BatchUpdateRequest> updates = updateRequestRepository.findAllPending(pageable);
            PageResponse<BatchResponse> response = new PageResponse<>();
            response.setData(updates.getContent().stream()
                    .map(ur -> {
                        BatchResponse baseResponse = batchMapper.toResponse(ur.getBatch());
                        try {
                            BatchRequest payload = OBJECT_MAPPER.readValue(ur.getPayloadJson(), BatchRequest.class);
                            String newLocationName = baseResponse.examLocationName();
                            if (payload.examLocationId() != null && !payload.examLocationId().equals(baseResponse.examLocationId())) {
                                newLocationName = examLocationRepository.findById(payload.examLocationId())
                                        .map(vn.sep490.backend.entity.ExamLocation::getName)
                                        .orElse(baseResponse.examLocationName());
                            }
                            return new BatchResponse(
                                    baseResponse.batchId(),
                                    payload.name() != null ? payload.name() : baseResponse.name(),
                                    baseResponse.courseId(),
                                    baseResponse.courseName(),
                                    payload.examLocationId() != null ? payload.examLocationId() : baseResponse.examLocationId(),
                                    newLocationName,
                                    payload.capacity() != null ? payload.capacity() : baseResponse.capacity(),
                                    baseResponse.currentLearners(),
                                    payload.startDate() != null ? payload.startDate() : baseResponse.startDate(),
                                    payload.endDate() != null ? payload.endDate() : baseResponse.endDate(),
                                    payload.note() != null ? payload.note() : baseResponse.note(),
                                    baseResponse.status(),
                                    baseResponse.rejectionNote(),
                                    baseResponse.hasPendingUpdate(),
                                    baseResponse.createdBy(),
                                    baseResponse.createdByName(),
                                    ur.getCreatedBy(), // updatedBy is the one who requested
                                    ur.getCreatedBy(), // updatedByName might not be available here directly
                                    ur.getCreatedAt(),
                                    ur.getCreatedAt(),
                                    baseResponse.version()
                            );
                        } catch (Exception e) {
                            log.error("Failed to parse batch update payload: {}", ur.getPayloadJson(), e);
                            return baseResponse;
                        }
                    })
                    .toList());
            response.setTotalElements(updates.getTotalElements());
            response.setTotalPages(updates.getTotalPages());
            response.setPageNumber(updates.getNumber() + 1);
            response.setPageSize(updates.getSize());
            return response;
        }

        // Default: CREATE_CLASS approvals
        Page<Batch> page = batchRepository.findPendingApprovals(pageable);
        return toPageResponse(page);
    }

    @Override
    @Transactional
    public BatchResponse reviewBatch(Long batchId, BatchReviewRequest request) {
        Batch batch = findBatchOrThrow(batchId);

        // BR-3: Optimistic locking
        if (!batch.getVersion().equals(request.version())) {
            throw new AppException(ErrorCode.BATCH_VERSION_MISMATCH);
        }

        boolean isApproval = "APPROVE".equalsIgnoreCase(request.action());

        if (isApproval) {
            return handleApproval(batch);
        } else {
            // BR-2: rejection note required
            if (request.rejectionNote() == null || request.rejectionNote().isBlank()) {
                throw new AppException(ErrorCode.BATCH_REJECT_REASON_REQUIRED);
            }
            return handleRejection(batch, request.rejectionNote());
        }
    }

    // ═══════════════════════════════════════════════════════════════════
    // PRIVATE HELPERS
    // ═══════════════════════════════════════════════════════════════════

    private BatchResponse handleApproval(Batch batch) {
        if (batch.getStatus() == BatchStatus.PENDING_APPROVAL) {
            // Branch A: CREATE_CLASS approval
            batch.setStatus(BatchStatus.OPEN);
            batchRepository.save(batch);

            // ═══ AUTO-ENROLLMENT (BR-46/BR-47/BR-48) ═══
            // Re-lock with pessimistic write to freeze capacity during enrollment
            Batch lockedBatch = batchRepository.findByIdWithPessimisticLock(batch.getBatchId())
                    .orElse(batch);

            // BR-46: Query eligible learners (4 gates: APPROVED_IDENTITY, course match, batch IS NULL, ACTIVE)
            // BR-47: Sorted by enrolledAt ASC (FIFO — first enrolled first served)
            List<Enrollment> eligiblePool = enrollmentRepository
                    .findEligibleLearnersForBatch(lockedBatch.getCourse().getCourseId(), null);

            // Slice by capacity
            int slotsAvailable = lockedBatch.getMaxLearners() - lockedBatch.getCurrentLearners();
            List<Enrollment> toEnroll = eligiblePool.stream()
                    .limit(Math.max(0, slotsAvailable))
                    .toList();

            // Assign batch FK for each enrolled learner
            for (Enrollment lc : toEnroll) {
                lc.setBatch(lockedBatch);
                enrollmentRepository.save(lc);
            }

            // Update counter
            lockedBatch.setCurrentLearners(lockedBatch.getCurrentLearners() + toEnroll.size());
            batchRepository.save(lockedBatch);

            log.info("Batch {} approved and set to OPEN. Auto-enrolled {} learners out of {} eligible.",
                    batch.getBatchId(), toEnroll.size(), eligiblePool.size());

        } else if (batch.getStatus() == BatchStatus.OPEN) {
            // Branch B: UPDATE_METADATA approval
            BatchUpdateRequest updateRequest = updateRequestRepository
                    .findByBatch_BatchIdAndStatus(batch.getBatchId(), BatchUpdateRequestStatus.PENDING)
                    .orElseThrow(() -> new AppException(ErrorCode.BATCH_INVALID_STATUS));

            // Apply delta JSON to live record
            try {
                BatchRequest delta = OBJECT_MAPPER.readValue(updateRequest.getPayloadJson(), BatchRequest.class);
                batch.setName(delta.name().trim());
                batch.setMaxLearners(delta.capacity());
                batch.setStartDate(delta.startDate());
                batch.setEndDate(delta.endDate());
                batch.setNote(delta.note() != null ? delta.note().trim() : batch.getNote());

                if (delta.examLocationId() != null) {
                    ExamLocation el = examLocationRepository.findById(delta.examLocationId())
                            .orElseThrow(() -> new AppException(ErrorCode.EXAM_LOCATION_NOT_FOUND));
                    batch.setExamLocation(el);
                }
            } catch (JsonProcessingException e) {
                log.error("Failed to deserialize batch update payload", e);
                throw new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION);
            }

            updateRequest.setStatus(BatchUpdateRequestStatus.APPROVED);
            updateRequestRepository.save(updateRequest);
            batchRepository.save(batch);

            log.info("Batch {} metadata update approved", batch.getBatchId());
        } else {
            throw new AppException(ErrorCode.BATCH_INVALID_STATUS);
        }

        // TODO: Dispatch approval notification to Manager
        return batchMapper.toResponse(batch);
    }

    private BatchResponse handleRejection(Batch batch, String rejectionNote) {
        if (batch.getStatus() == BatchStatus.PENDING_APPROVAL) {
            // Branch A: Reject creation
            batch.setStatus(BatchStatus.REJECTED);
            batch.setRejectionNote(rejectionNote);
            batchRepository.save(batch);
        } else if (batch.getStatus() == BatchStatus.OPEN) {
            // Branch B: Reject update
            BatchUpdateRequest updateRequest = updateRequestRepository
                    .findByBatch_BatchIdAndStatus(batch.getBatchId(), BatchUpdateRequestStatus.PENDING)
                    .orElseThrow(() -> new AppException(ErrorCode.BATCH_INVALID_STATUS));

            updateRequest.setStatus(BatchUpdateRequestStatus.REJECTED);
            updateRequest.setRejectionNote(rejectionNote);
            updateRequestRepository.save(updateRequest);
            // Live record untouched per BR-38
        } else {
            throw new AppException(ErrorCode.BATCH_INVALID_STATUS);
        }

        // TODO: Dispatch rejection notification to Manager
        return batchMapper.toResponse(batch);
    }

    private Batch findBatchOrThrow(Long batchId) {
        return batchRepository.findById(batchId)
                .orElseThrow(() -> new AppException(ErrorCode.BATCH_NOT_FOUND));
    }

    private void validateDateRange(LocalDate startDate, LocalDate endDate) {
        if (startDate != null && startDate.isBefore(LocalDate.now())) {
            throw new AppException(ErrorCode.BATCH_DATE_IN_PAST);
        }
        if (startDate != null && endDate != null && !endDate.isAfter(startDate)) {
            throw new AppException(ErrorCode.BATCH_INVALID_DATE_RANGE);
        }
    }

    private void validateLearnerEligibility(Enrollment lc, Batch batch) {
        // BR-1 (BR-32): 4 eligibility gates
        // Gate 1: profile_status == APPROVED_IDENTITY
        if (lc.getProfileStatus() != ProfileStatus.APPROVED_IDENTITY) {
            throw new AppException(ErrorCode.BATCH_LEARNER_NOT_ELIGIBLE);
        }
        // Gate 2: course must match
        if (!lc.getCourse().getCourseId().equals(batch.getCourse().getCourseId())) {
            throw new AppException(ErrorCode.BATCH_LEARNER_NOT_ELIGIBLE);
        }
        // Gate 3: must not already be assigned to a batch
        if (lc.getBatch() != null) {
            throw new AppException(ErrorCode.BATCH_LEARNER_NOT_ELIGIBLE);
        }
        // Gate 4: status must be ACTIVE
        if (lc.getLearningStatus() != LearnerCourseStatus.ACTIVE) {
            throw new AppException(ErrorCode.BATCH_LEARNER_NOT_ELIGIBLE);
        }
    }

    private String getCurrentUserId() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    private PageResponse<BatchResponse> toPageResponse(Page<Batch> page) {
        PageResponse<BatchResponse> response = new PageResponse<>();
        response.setData(page.getContent().stream().map(batchMapper::toResponse).toList());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setPageNumber(page.getNumber() + 1);
        response.setPageSize(page.getSize());
        return response;
    }
}
