package vn.sep490.backend.service.impl;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import vn.sep490.backend.dto.request.CourseFeeBatchRequest;
import vn.sep490.backend.dto.request.CourseRequest;
import vn.sep490.backend.dto.request.validation.DraftGroup;
import vn.sep490.backend.dto.request.validation.SubmitGroup;
import vn.sep490.backend.dto.response.CourseResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.entity.Course;
import vn.sep490.backend.entity.CourseFeeBatch;
import vn.sep490.backend.enums.CourseStatus;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.CourseMapper;
import vn.sep490.backend.mapper.PublicCourseMapper;
import vn.sep490.backend.repository.CourseRepository;
import vn.sep490.backend.service.CourseService;
import vn.sep490.backend.service.EmailService;

import java.io.IOException;
import java.math.BigDecimal;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class CourseServiceImpl implements CourseService {

    private final CourseRepository courseRepository;
    private final CourseMapper courseMapper;
    private final PublicCourseMapper publicCourseMapper;
    private final Validator validator;
    private final EmailService emailService;
    private final com.cloudinary.Cloudinary cloudinary;

    private String getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null) {
            boolean isOwner = auth.getAuthorities().stream()
                    .map(GrantedAuthority::getAuthority)
                    .anyMatch(role -> role.equals("ROLE_OWNER"));
            boolean isManager = auth.getAuthorities().stream()
                    .map(GrantedAuthority::getAuthority)
                    .anyMatch(role -> role.equals("ROLE_MANAGER"));

            if (isOwner && !isManager) {
                throw new AccessDeniedException("Owner role access is strictly denied.");
            }
            return auth.getName();
        }
        throw new AccessDeniedException("Unauthorized");
    }

    private int parseDurationToDays(String duration) {
        if (duration == null || duration.trim().isEmpty())
            return 0;
        String lower = duration.toLowerCase();
        int number = 0;
        try {
            String numStr = lower.replaceAll("[^0-9]", "");
            if (!numStr.isEmpty()) {
                number = Integer.parseInt(numStr);
            }
        } catch (Exception e) {
            return 0;
        }

        if (lower.contains("tháng"))
            return number * 30;
        if (lower.contains("tuần"))
            return number * 7;
        if (lower.contains("năm"))
            return number * 365;
        return number; // Mặc định là ngày
    }

    private void validateCourseGuardrails(CourseRequest request) {
        if (request.feeBatches() == null || request.feeBatches().isEmpty()) {
            return; // Nếu không có đợt nào thì có thể là thanh toán 1 lần
        }

        BigDecimal sum = BigDecimal.ZERO;
        int courseDays = parseDurationToDays(request.duration());
        int previousDays = -1;

        for (int i = 0; i < request.feeBatches().size(); i++) {
            CourseFeeBatchRequest batch = request.feeBatches().get(i);
            sum = sum.add(batch.cost());

            if (i == 0 && batch.duration() != 0) {
                throw new IllegalArgumentException("Ngày của đợt thanh toán đầu tiên phải là 0 (Lúc đăng ký).");
            }

            if (batch.duration() <= previousDays) {
                throw new IllegalArgumentException("Số ngày của các đợt thanh toán phải tăng dần.");
            }
            previousDays = batch.duration();

            if (batch.duration() > courseDays && courseDays > 0) {
                throw new IllegalArgumentException("Ngày thanh toán không được vượt quá tổng thời lượng khóa học.");
            }
        }

        if (sum.compareTo(request.totalCost()) != 0) {
            throw new IllegalArgumentException("Tổng số tiền trả theo đợt phải bằng tổng học phí");
        }
    }

    private byte[] validateImage(MultipartFile image) {
        if (image == null || image.isEmpty())
            return null;
        if (image.getSize() > 5 * 1024 * 1024) {
            throw new IllegalArgumentException("Kích thước ảnh không được vượt quá 5MB");
        }
        try {
            byte[] bytes = image.getBytes();
            if (bytes.length < 4)
                throw new IllegalArgumentException("File ảnh không hợp lệ");
            boolean isJpeg = (bytes[0] == (byte) 0xFF && bytes[1] == (byte) 0xD8);
            boolean isPng = (bytes[0] == (byte) 0x89 && bytes[1] == (byte) 0x50 && bytes[2] == (byte) 0x4E
                    && bytes[3] == (byte) 0x47);
            boolean isWebp = (bytes[0] == (byte) 0x52 && bytes[1] == (byte) 0x49 && bytes[2] == (byte) 0x46
                    && bytes[3] == (byte) 0x46);
            if (!isJpeg && !isPng && !isWebp) {
                throw new IllegalArgumentException("Định dạng file ảnh không hợp lệ (Chỉ hỗ trợ JPG, PNG, WEBP)");
            }
            return bytes;
        } catch (IOException e) {
            throw new IllegalArgumentException("Lỗi khi đọc file ảnh", e);
        }
    }

    private void processAndUploadImageAsync(Long courseId, byte[] bytes) {
        java.util.concurrent.CompletableFuture.runAsync(() -> {
            try {
                java.io.File tempFile = java.io.File.createTempFile("upload_", ".webp");
                com.sksamuel.scrimage.ImmutableImage.loader().fromBytes(bytes)
                        .output(com.sksamuel.scrimage.webp.WebpWriter.DEFAULT, tempFile);

                java.util.Map uploadResult = cloudinary.uploader().upload(tempFile,
                        com.cloudinary.utils.ObjectUtils.emptyMap());
                String url = uploadResult.get("secure_url").toString();
                tempFile.delete();

                Course course = courseRepository.findById(courseId).orElse(null);
                if (course != null) {
                    course.setImage(url);
                    courseRepository.save(course);
                }
            } catch (Exception e) {
                log.error("Lỗi khi xử lý ảnh bất đồng bộ", e);
            }
        });
    }

    private void validateRequest(CourseRequest request) {
        if ("PENDING_APPROVAL".equals(request.status())) {
            String content = request.content();
            if (content == null || content.replaceAll("<[^>]*>", "").trim().isEmpty()) {
                throw new IllegalArgumentException("Nội dung chi tiết không được để trống.");
            }
            Set<ConstraintViolation<CourseRequest>> violations = validator.validate(request, SubmitGroup.class,
                    DraftGroup.class);
            if (!violations.isEmpty()) {
                throw new IllegalArgumentException(violations.iterator().next().getMessage());
            }

            if (request.feeBatches() != null) {
                for (var batch : request.feeBatches()) {
                    Set<ConstraintViolation<CourseFeeBatchRequest>> batchViolations = validator.validate(batch,
                            SubmitGroup.class);
                    if (!batchViolations.isEmpty()) {
                        throw new IllegalArgumentException(batchViolations.iterator().next().getMessage());
                    }
                }
            }
            validateCourseGuardrails(request);
        } else {
            Set<ConstraintViolation<CourseRequest>> violations = validator.validate(request, DraftGroup.class);
            if (!violations.isEmpty()) {
                throw new IllegalArgumentException(violations.iterator().next().getMessage());
            }
        }
    }

    @Override
    @Transactional
    public CourseResponse createCourse(CourseRequest request, MultipartFile image) {
        String currentUser = getCurrentUser();

        validateRequest(request);

        if (courseRepository.existsByName(request.name())) {
            throw new AppException(ErrorCode.COURSE_NAME_DUPLICATED);
        }

        final Course courseEntity = courseMapper.toEntity(request);

        if (request.status() == null) {
            courseEntity.setStatus(CourseStatus.PENDING_APPROVAL);
        }

        byte[] imageBytes = validateImage(image);

        if (request.feeBatches() != null) {
            List<CourseFeeBatch> feeBatches = request.feeBatches().stream()
                    .map(batchRequest -> courseMapper.toEntity(batchRequest, courseEntity))
                    .collect(Collectors.toList());
            courseEntity.setFeeBatches(feeBatches);
        }

        Course savedCourse = courseRepository.save(courseEntity);

        if (imageBytes != null) {
            processAndUploadImageAsync(savedCourse.getCourseId(), imageBytes);
        }

        if (CourseStatus.PENDING_APPROVAL.equals(savedCourse.getStatus())) {
            emailService.sendCourseApprovalRequestEmail("owner@drivehub.vn", currentUser, savedCourse.getName());
        }

        return courseMapper.toResponse(savedCourse, savedCourse.getFeeBatches());
    }

    @Override
    @Transactional
    public CourseResponse updateCourse(Long courseId, CourseRequest request, MultipartFile image) {
        String currentUser = getCurrentUser();
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION));

        if (request.version() != null && !request.version().equals(course.getVersion().longValue())) {
            throw new org.springframework.dao.OptimisticLockingFailureException("Version mismatch");
        }

        if (course.getCreatedBy() != null && !course.getCreatedBy().equals(currentUser)) {
            throw new AccessDeniedException("You do not have permission to modify this course");
        }

        validateRequest(request);

        if (!course.getName().equals(request.name())) {
            Course existingCourse = courseRepository.findByName(request.name()).orElse(null);
            if (existingCourse != null) {
                boolean isSameCourse = false;
                if (existingCourse.getCourseId().equals(course.getCourseId())) {
                    isSameCourse = true;
                }
                if (course.getLiveCourse() != null
                        && existingCourse.getCourseId().equals(course.getLiveCourse().getCourseId())) {
                    isSameCourse = true;
                }
                if (existingCourse.getLiveCourse() != null
                        && existingCourse.getLiveCourse().getCourseId().equals(course.getCourseId())) {
                    isSameCourse = true;
                }
                if (!isSameCourse) {
                    throw new AppException(ErrorCode.COURSE_NAME_DUPLICATED);
                }
            }
        }

        Course targetCourse = course;
        boolean isCreatingDraft = false;

        if (course.getStatus() == CourseStatus.PUBLISHED && course.getLiveCourse() == null) {
            Course draft = null;
            if (course.getShadowDrafts() != null) {
                draft = course.getShadowDrafts().stream()
                        .filter(d -> d.getEditStatus() == vn.sep490.backend.enums.CourseEditStatus.EDITING_DRAFT
                                || d.getEditStatus() == vn.sep490.backend.enums.CourseEditStatus.PENDING_UPDATE)
                        .findFirst().orElse(null);
            }

            if (draft != null) {
                targetCourse = draft;
                isCreatingDraft = false; // it's already created
            } else {
                targetCourse = new Course();
                targetCourse.setLiveCourse(course);
                targetCourse.setCreatedBy(course.getCreatedBy());
                targetCourse.setCreatedAt(java.time.LocalDateTime.now());
                targetCourse.setFeeBatches(new java.util.ArrayList<>());
                isCreatingDraft = true;
            }
        }

        targetCourse.setCategory(request.category());
        targetCourse.setName(request.name());
        targetCourse.setDescription(request.description());
        targetCourse.setContent(request.content());
        targetCourse.setDuration(request.duration());
        targetCourse.setTotalCost(request.totalCost());
        targetCourse.setNote(request.note());
        targetCourse.setRejectionNote(null);
        targetCourse.setDeactivationReason(null);

        byte[] imageBytes = validateImage(image);
        if (imageBytes == null && isCreatingDraft && course.getImage() != null) {
            targetCourse.setImage(course.getImage());
        }

        if (request.feeBatches() != null) {
            if (targetCourse.getFeeBatches() == null) {
                targetCourse.setFeeBatches(new java.util.ArrayList<>());
            }
            targetCourse.getFeeBatches().clear();
            final Course finalTargetCourse = targetCourse;
            List<CourseFeeBatch> feeBatches = request.feeBatches().stream()
                    .map(batchRequest -> courseMapper.toEntity(batchRequest, finalTargetCourse))
                    .collect(Collectors.toList());
            targetCourse.getFeeBatches().addAll(feeBatches);
        }

        if (targetCourse.getLiveCourse() != null && isCourseIdentical(targetCourse, targetCourse.getLiveCourse())) {
            Course liveCourse = targetCourse.getLiveCourse();
            liveCourse.setEditStatus(vn.sep490.backend.enums.CourseEditStatus.NONE);
            courseRepository.save(liveCourse);

            if (!isCreatingDraft) {
                liveCourse.getShadowDrafts().remove(targetCourse);
                targetCourse.setLiveCourse(null);
                courseRepository.delete(targetCourse);
            }
            courseRepository.save(liveCourse);
            return courseMapper.toResponse(liveCourse, liveCourse.getFeeBatches());
        }

        if (request.status() != null) {
            CourseStatus oldStatus = targetCourse.getStatus();
            CourseStatus newStatus = CourseStatus.valueOf(request.status());

            if (isCreatingDraft) {
                if (CourseStatus.PENDING_APPROVAL.equals(newStatus)) {
                    targetCourse.setStatus(CourseStatus.PENDING_APPROVAL);
                    targetCourse.setEditStatus(vn.sep490.backend.enums.CourseEditStatus.PENDING_UPDATE);
                    course.setEditStatus(vn.sep490.backend.enums.CourseEditStatus.PENDING_UPDATE);
                    emailService.sendCourseApprovalRequestEmail("owner@drivehub.vn", currentUser,
                            targetCourse.getName());
                } else {
                    targetCourse.setStatus(CourseStatus.DRAFT);
                    targetCourse.setEditStatus(vn.sep490.backend.enums.CourseEditStatus.EDITING_DRAFT);
                    course.setEditStatus(vn.sep490.backend.enums.CourseEditStatus.EDITING_DRAFT);
                }
            } else {
                targetCourse.setStatus(newStatus);

                if (targetCourse.getLiveCourse() != null) {
                    if (CourseStatus.PENDING_APPROVAL.equals(newStatus)) {
                        targetCourse.setEditStatus(vn.sep490.backend.enums.CourseEditStatus.PENDING_UPDATE);
                        targetCourse.getLiveCourse()
                                .setEditStatus(vn.sep490.backend.enums.CourseEditStatus.PENDING_UPDATE);
                    } else {
                        targetCourse.setEditStatus(vn.sep490.backend.enums.CourseEditStatus.EDITING_DRAFT);
                        targetCourse.getLiveCourse()
                                .setEditStatus(vn.sep490.backend.enums.CourseEditStatus.EDITING_DRAFT);
                    }
                }

                if (CourseStatus.DRAFT.equals(oldStatus) && CourseStatus.PENDING_APPROVAL.equals(newStatus)) {
                    emailService.sendCourseApprovalRequestEmail("owner@drivehub.vn", currentUser,
                            targetCourse.getName());
                }
            }
        }

        if (isCreatingDraft) {
            courseRepository.save(course);
        }
        Course savedCourse = courseRepository.save(targetCourse);

        if (imageBytes != null) {
            processAndUploadImageAsync(savedCourse.getCourseId(), imageBytes);
        }

        return courseMapper.toResponse(savedCourse, savedCourse.getFeeBatches());
    }

    @Override
    @Transactional
    public void discardDraft(Long courseId) {
        String currentUser = getCurrentUser();
        Course liveCourse = courseRepository.findById(courseId)
                .orElseThrow(() -> new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION));

        if (liveCourse.getCreatedBy() != null && !liveCourse.getCreatedBy().equals(currentUser)) {
            throw new AccessDeniedException("You do not have permission to modify this course");
        }

        if (liveCourse.getEditStatus() != vn.sep490.backend.enums.CourseEditStatus.EDITING_DRAFT) {
            throw new IllegalArgumentException("Khóa học không ở trạng thái đang chỉnh sửa bản nháp.");
        }

        Course shadowDraft = null;
        for (Course draft : liveCourse.getShadowDrafts()) {
            if (draft.getEditStatus() == vn.sep490.backend.enums.CourseEditStatus.EDITING_DRAFT) {
                shadowDraft = draft;
                break;
            }
        }

        if (shadowDraft != null) {
            liveCourse.getShadowDrafts().remove(shadowDraft);
            courseRepository.delete(shadowDraft);
        }

        liveCourse.setEditStatus(vn.sep490.backend.enums.CourseEditStatus.NONE);
        courseRepository.save(liveCourse);
    }

    @Override
    @Transactional
    public void deleteCourse(Long courseId) {
        String currentUser = getCurrentUser();
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION));

        if (course.getCreatedBy() != null && !course.getCreatedBy().equals(currentUser)) {
            throw new AccessDeniedException("You do not have permission to delete this course");
        }

        if (course.getStatus() != CourseStatus.DRAFT && course.getStatus() != CourseStatus.REJECTED) {
            throw new IllegalArgumentException("Chỉ có thể xóa khóa học ở trạng thái bản nháp hoặc bị từ chối.");
        }

        course.setIsActive(false);
        courseRepository.save(course);
    }

    @Override
    @Transactional
    public void cancelApproval(Long courseId) {
        String currentUser = getCurrentUser();
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION));

        if (course.getCreatedBy() != null && !course.getCreatedBy().equals(currentUser)) {
            throw new AccessDeniedException("You do not have permission to modify this course");
        }

        if (course.getStatus() != CourseStatus.PENDING_APPROVAL &&
                course.getEditStatus() != vn.sep490.backend.enums.CourseEditStatus.PENDING_UPDATE &&
                course.getEditStatus() != vn.sep490.backend.enums.CourseEditStatus.PENDING_DEACTIVATE) {
            throw new IllegalArgumentException("Khóa học không ở trạng thái chờ duyệt.");
        }

        if (course.getLiveCourse() != null) {
            course.getLiveCourse().setEditStatus(vn.sep490.backend.enums.CourseEditStatus.EDITING_DRAFT);
            course.setEditStatus(vn.sep490.backend.enums.CourseEditStatus.EDITING_DRAFT);
            if (course.getStatus() == CourseStatus.PENDING_APPROVAL) {
                course.setStatus(CourseStatus.DRAFT);
            }
        } else if (course.getEditStatus() == vn.sep490.backend.enums.CourseEditStatus.PENDING_DEACTIVATE) {
            course.setEditStatus(vn.sep490.backend.enums.CourseEditStatus.NONE);
            course.setDeactivationReason(null);
            emailService.sendCourseDeactivationCancelEmail("owner@drivehub.vn", currentUser, course.getName());
        } else {
            course.setStatus(CourseStatus.DRAFT);
        }

        courseRepository.save(course);
        if (course.getEditStatus() != null && course.getEditStatus() != vn.sep490.backend.enums.CourseEditStatus.NONE
                && course.getEditStatus() != vn.sep490.backend.enums.CourseEditStatus.PENDING_DEACTIVATE) {
            emailService.sendCourseApprovalCancelEmail("owner@drivehub.vn", currentUser, course.getName());
        }
    }

    @Override
    @Transactional(readOnly = true)
    public CourseResponse getCourseById(Long courseId) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION));

        return courseMapper.toResponse(course, course.getFeeBatches());
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<CourseResponse> getCourses(Pageable pageable, String search, String status, String editStatus, vn.sep490.backend.enums.CourseCategory category) {
        String currentUser = getCurrentUser();

        int size = pageable.getPageSize();
        if (size > 10) {
            size = 10;
        }

        Pageable effectivePageable = PageRequest.of(pageable.getPageNumber(), size);

        CourseStatus courseStatus = null;
        if (status != null && !status.isEmpty()) {
            try {
                courseStatus = CourseStatus.valueOf(status.toUpperCase());
            } catch (IllegalArgumentException e) {
                // Ignore invalid status
            }
        }

        vn.sep490.backend.enums.CourseEditStatus courseEditStatus = null;
        if (editStatus != null && !editStatus.isEmpty()) {
            try {
                courseEditStatus = vn.sep490.backend.enums.CourseEditStatus.valueOf(editStatus.toUpperCase());
            } catch (IllegalArgumentException e) {
                // Ignore invalid status
            }
        }

        Page<Course> courses = courseRepository.findByCreatedByAndFilters(currentUser, courseStatus, courseEditStatus,
                search, category, effectivePageable);

        List<CourseResponse> data = courses.getContent().stream()
                .map(course -> courseMapper.toResponse(course, null))
                .collect(Collectors.toList());

        PageResponse<CourseResponse> response = new PageResponse<>();
        response.setPageNumber(courses.getNumber() + 1);
        response.setPageSize(courses.getSize());
        response.setTotalPages(courses.getTotalPages());
        response.setTotalElements(courses.getTotalElements());
        response.setData(data);

        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<CourseResponse> getPendingApprovals(Pageable pageable, String type) {
        int size = pageable.getPageSize();
        if (size > 10)
            size = 10;

        Sort sortBy = Sort.by(Sort.Direction.DESC, "updatedAt");
        Pageable effectivePageable = PageRequest.of(pageable.getPageNumber(), size, sortBy);

        Page<Course> courses = courseRepository.findPendingApprovals(type, effectivePageable);

        List<CourseResponse> data = courses.getContent().stream()
                .map(course -> courseMapper.toResponse(course, course.getFeeBatches()))
                .collect(Collectors.toList());

        PageResponse<CourseResponse> response = new PageResponse<>();
        response.setPageNumber(courses.getNumber() + 1);
        response.setPageSize(courses.getSize());
        response.setTotalPages(courses.getTotalPages());
        response.setTotalElements(courses.getTotalElements());
        response.setData(data);

        return response;
    }

    @Override
    @Transactional
    public CourseResponse reviewCourse(Long courseId, vn.sep490.backend.dto.request.CourseReviewRequest request) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION)); // 404

        if (request.version() == null || !request.version().equals(course.getVersion().longValue())) {
            throw new org.springframework.dao.OptimisticLockingFailureException("Version mismatch");
        }

        boolean isApprove = "APPROVE".equalsIgnoreCase(request.action());
        boolean isReject = "REJECT".equalsIgnoreCase(request.action());

        if (isReject && (request.rejectionNote() == null || request.rejectionNote().trim().isEmpty())) {
            throw new IllegalArgumentException("Vui lòng nhập lý do từ chối.");
        }

        if (isReject) {
            if (course.getLiveCourse() != null) {
                course.setStatus(CourseStatus.REJECTED);
                course.setEditStatus(vn.sep490.backend.enums.CourseEditStatus.EDITING_DRAFT);
                course.getLiveCourse().setEditStatus(vn.sep490.backend.enums.CourseEditStatus.EDITING_DRAFT);
            } else if (course.getStatus() == CourseStatus.PENDING_APPROVAL) {
                course.setStatus(CourseStatus.REJECTED);
            } else if (course.getEditStatus() == vn.sep490.backend.enums.CourseEditStatus.PENDING_DEACTIVATE) {
                course.setEditStatus(vn.sep490.backend.enums.CourseEditStatus.NONE);
            } else {
                throw new IllegalStateException("Course is not in a pending review state");
            }
            course.setRejectionNote(request.rejectionNote());
        } else if (isApprove) {
            if (course.getLiveCourse() != null) {
                Course liveCourse = course.getLiveCourse();
                liveCourse.setCategory(course.getCategory());
                liveCourse.setName(course.getName());
                liveCourse.setDescription(course.getDescription());
                liveCourse.setContent(course.getContent());
                liveCourse.setDuration(course.getDuration());
                liveCourse.setTotalCost(course.getTotalCost());
                liveCourse.setImage(course.getImage());
                liveCourse.setNote(course.getNote());
                liveCourse.setEditStatus(vn.sep490.backend.enums.CourseEditStatus.NONE);

                liveCourse.getFeeBatches().clear();
                if (course.getFeeBatches() != null) {
                    for (CourseFeeBatch b : course.getFeeBatches()) {
                        CourseFeeBatch copy = CourseFeeBatch.builder()
                                .name(b.getName())
                                .cost(b.getCost())
                                .duration(b.getDuration())
                                .course(liveCourse)
                                .build();
                        liveCourse.getFeeBatches().add(copy);
                    }
                }

                liveCourse.getShadowDrafts().remove(course);
                course.setLiveCourse(null);
                courseRepository.delete(course);
                return courseMapper.toResponse(courseRepository.save(liveCourse), liveCourse.getFeeBatches());
            } else if (course.getStatus() == CourseStatus.PENDING_APPROVAL) {
                course.setStatus(CourseStatus.PUBLISHED);
                course.setRejectionNote(null);
            } else if (course.getEditStatus() == vn.sep490.backend.enums.CourseEditStatus.PENDING_DEACTIVATE) {
                course.setStatus(CourseStatus.DEACTIVATED);
                course.setEditStatus(vn.sep490.backend.enums.CourseEditStatus.NONE);
                course.setRejectionNote(null);
            } else {
                throw new IllegalStateException("Course is not in a pending review state");
            }
        } else {
            throw new IllegalArgumentException("Hành động phải là APPROVE (duyệt) hoặc REJECT (từ chối).");
        }

        Course savedCourse = courseRepository.save(course);
        return courseMapper.toResponse(savedCourse, savedCourse.getFeeBatches());
    }

    private boolean isCourseIdentical(Course draft, Course liveCourse) {
        if (!java.util.Objects.equals(draft.getName(), liveCourse.getName()))
            return false;
        if (!java.util.Objects.equals(draft.getDescription(), liveCourse.getDescription()))
            return false;
        if (!java.util.Objects.equals(draft.getContent(), liveCourse.getContent()))
            return false;
        if (!java.util.Objects.equals(draft.getDuration(), liveCourse.getDuration()))
            return false;

        if (draft.getTotalCost() != null && liveCourse.getTotalCost() != null) {
            if (draft.getTotalCost().compareTo(liveCourse.getTotalCost()) != 0)
                return false;
        } else if (draft.getTotalCost() != liveCourse.getTotalCost()) {
            return false;
        }

        if (!java.util.Objects.equals(draft.getNote(), liveCourse.getNote()))
            return false;
        if (!java.util.Objects.equals(draft.getImage(), liveCourse.getImage()))
            return false;

        List<CourseFeeBatch> draftBatches = draft.getFeeBatches() == null ? new java.util.ArrayList<>()
                : draft.getFeeBatches();
        List<CourseFeeBatch> liveBatches = liveCourse.getFeeBatches() == null ? new java.util.ArrayList<>()
                : liveCourse.getFeeBatches();

        if (draftBatches.size() != liveBatches.size())
            return false;

        for (int i = 0; i < draftBatches.size(); i++) {
            CourseFeeBatch db = draftBatches.get(i);
            CourseFeeBatch lb = liveBatches.get(i);
            if (!java.util.Objects.equals(db.getName(), lb.getName()))
                return false;
            if (!java.util.Objects.equals(db.getDuration(), lb.getDuration()))
                return false;

            if (db.getCost() != null && lb.getCost() != null) {
                if (db.getCost().compareTo(lb.getCost()) != 0)
                    return false;
            } else if (db.getCost() != lb.getCost()) {
                return false;
            }
        }
        return true;
    }

    @Override
    @org.springframework.transaction.annotation.Transactional
    public void requestDeactivate(Long courseId, vn.sep490.backend.dto.request.CourseDeactivateRequest request) {
        String currentUser = getCurrentUser();
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new vn.sep490.backend.exception.AppException(
                        vn.sep490.backend.exception.ErrorCode.UNCATEGORIZED_EXCEPTION));

        if (course.getCreatedBy() != null && !course.getCreatedBy().equals(currentUser)) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "You do not have permission to modify this course");
        }

        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw new IllegalArgumentException("Khóa học chưa được xuất bản.");
        }

        if (course.getEditStatus() != null && course.getEditStatus() != vn.sep490.backend.enums.CourseEditStatus.NONE) {
            throw new IllegalArgumentException("Khóa học đã có yêu cầu chỉnh sửa đang chờ xử lý.");
        }

        course.setDeactivationReason(request.getReason());
        course.setEditStatus(vn.sep490.backend.enums.CourseEditStatus.PENDING_DEACTIVATE);
        courseRepository.save(course);

        emailService.sendCourseDeactivationRequestEmail("owner@drivehub.vn", currentUser, course.getName(),
                request.getReason());
    }

    // ─── UC-06: Public Catalog ────────────────────────────────────────────────

    /**
     * BR-1: Filters WHERE status = PUBLISHED.
     * BR-2: liveCourse IS NULL -> always reads the Live record.
     * BR-3: Sanitised keyword (null-safe), price range filters, pageable sort.
     */
    @Override
    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public vn.sep490.backend.dto.response.PageResponse<vn.sep490.backend.dto.response.PublicCourseCardResponse> getPublicCatalog(
            String keyword,
            vn.sep490.backend.enums.CourseCategory category,
            java.math.BigDecimal minCost,
            java.math.BigDecimal maxCost,
            Pageable pageable) {

        // BR-3: trim blank keyword to null so JPQL (:keyword IS NULL) branch fires
        String sanitisedKeyword = (keyword != null && !keyword.isBlank()) ? keyword.trim() : null;

        org.springframework.data.domain.Page<Course> page = courseRepository.findPublishedCatalog(sanitisedKeyword,
                category, minCost, maxCost, pageable);

        vn.sep490.backend.dto.response.PageResponse<vn.sep490.backend.dto.response.PublicCourseCardResponse> response = new vn.sep490.backend.dto.response.PageResponse<>();
        response.pageNumber = page.getNumber() + 1;
        response.pageSize = page.getSize();
        response.totalPages = page.getTotalPages();
        response.totalElements = page.getTotalElements();
        response.data = page.getContent().stream()
                .map(publicCourseMapper::toCardResponse)
                .collect(java.util.stream.Collectors.toList());
        return response;
    }

    /**
     * BR-1 + BR-2: findPublishedById returns empty when status != PUBLISHED or is a
     * shadow draft.
     * Ex-1: throws COURSE_NOT_FOUND (404) to avoid leaking existence of non-public
     * IDs.
     * BR-4: ctaAction resolved inside the mapper via SecurityContextHolder.
     */
    @Override
    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public vn.sep490.backend.dto.response.PublicCourseDetailResponse getPublicCourseDetail(Long courseId) {
        Course course = courseRepository.findPublishedById(courseId)
                .orElseThrow(() -> new AppException(ErrorCode.COURSE_NOT_FOUND));
        return publicCourseMapper.toDetailResponse(course);
    }
}
