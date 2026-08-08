package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.multipart.MultipartFile;
import vn.sep490.backend.dto.request.LearnerProgressManualRequest;
import vn.sep490.backend.dto.response.BulkJobResponse;
import vn.sep490.backend.dto.response.LearnerProgressResultResponse;
import vn.sep490.backend.entity.Course;
import vn.sep490.backend.entity.LearnerProfile;
import vn.sep490.backend.entity.LearnerProgress;
import vn.sep490.backend.entity.LearningProgressSetting;
import vn.sep490.backend.repository.CourseRepository;
import vn.sep490.backend.repository.EnrollmentRepository;
import vn.sep490.backend.repository.LearnerProfileRepository;
import vn.sep490.backend.repository.LearnerProgressRepository;
import vn.sep490.backend.repository.LearningProgressSettingRepository;
import vn.sep490.backend.service.LearnerProgressService;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class LearnerProgressServiceImpl implements LearnerProgressService {

    private final LearnerProgressRepository learnerProgressRepository;
    private final LearnerProfileRepository learnerProfileRepository;
    private final CourseRepository courseRepository;
    private final LearningProgressSettingRepository settingRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final TransactionTemplate transactionTemplate;

    // In-memory store for async jobs
    private final Map<String, BulkJobResponse> jobStore = new ConcurrentHashMap<>();

    @Override
    public List<LearnerProgressResultResponse> updateManualProgress(LearnerProgressManualRequest request) {
        return processProgressUpdate(request.progressSettingId(), request.courseIds(), request.cccdList());
    }

    @Override
    public BulkJobResponse updateBulkProgress(Long progressSettingId, List<Long> courseIds, MultipartFile file) {
        // Validation: Verify progress type
        LearningProgressSetting setting = settingRepository.findById(progressSettingId).orElse(null);
        if (setting == null) {
            throw new IllegalArgumentException("Không tìm thấy Loại tiến độ học");
        }
        
        // Validation: Verify course
        List<Course> courses = courseRepository.findAllById(courseIds);
        if (courses.isEmpty()) {
            throw new IllegalArgumentException("Không tìm thấy Hạng học nào");
        }

        // Validate Excel and extract CCCD synchronously to avoid keeping file stream open
        List<String> cccdList = extractCccdFromExcel(file);
        
        // Create Job
        String jobId = UUID.randomUUID().toString();
        BulkJobResponse job = BulkJobResponse.builder()
                .jobId(jobId)
                .status("Pending")
                .totalRows(cccdList.size())
                .processedRows(0)
                .errors(new ArrayList<>())
                .build();
        jobStore.put(jobId, job);

        // Async process
        CompletableFuture.runAsync(() -> processExcelAsync(jobId, setting, courses, cccdList));

        return job;
    }

    @Override
    public BulkJobResponse getBulkJobStatus(String jobId) {
        BulkJobResponse job = jobStore.get(jobId);
        if (job == null) {
            throw new IllegalArgumentException("Không tìm thấy tiến trình với ID: " + jobId);
        }
        return job;
    }

    private void processExcelAsync(String jobId, LearningProgressSetting setting, List<Course> courses, List<String> cccdList) {
        BulkJobResponse job = jobStore.get(jobId);
        job.setStatus("Processing");

        try {
            List<LearnerProgressResultResponse> errors = new ArrayList<>();
            int processed = 0;

            List<LearnerProfile> profiles = learnerProfileRepository.findByCccdNumberIn(cccdList);
            Map<String, LearnerProfile> profileMap = profiles.stream()
                    .collect(Collectors.toMap(LearnerProfile::getCccdNumber, Function.identity()));

            for (String cccd : cccdList) {
                LearnerProfile profile = profileMap.get(cccd);
                if (profile == null) {
                    errors.add(createErrorResponse(null, cccd, "Học viên không tồn tại hoặc CCCD sai"));
                } else if (profile.getUser() != null && profile.getUser().getStatus() != vn.sep490.backend.enums.UserStatus.ACTIVE) {
                    errors.add(createErrorResponse(profile, cccd, "Học viên không ở trạng thái ACTIVE"));
                } else {
                    for (Course course : courses) {
                        try {
                            transactionTemplate.execute(status -> {
                                boolean isEnrolled = enrollmentRepository.existsByLearnerAndCourse(
                                        profile.getUser(), course);
                                if (!isEnrolled) {
                                    errors.add(createErrorResponse(profile, cccd, course.getName(), "Học viên chưa đăng ký hạng học này"));
                                    return false;
                                }

                                boolean exists = learnerProgressRepository.existsByLearnerProfileLearnerProfileIdAndCourseCourseIdAndProgressSettingProgressSettingId(
                                        profile.getLearnerProfileId(), course.getCourseId(), setting.getProgressSettingId());
                                if (exists) {
                                    errors.add(createErrorResponse(profile, cccd, course.getName(), "Tiến độ học này đã được cập nhật trước đó"));
                                    return false;
                                }

                                LearnerProgress progress = LearnerProgress.builder()
                                        .learnerProfile(profile)
                                        .course(course)
                                        .progressSetting(setting)
                                        .build();
                                learnerProgressRepository.saveAndFlush(progress);
                                return true;
                            });
                        } catch (OptimisticLockingFailureException | org.springframework.dao.DataIntegrityViolationException e) {
                            errors.add(createErrorResponse(profile, cccd, course.getName(), "Dữ liệu đã bị thay đổi bởi người khác, vui lòng kiểm tra lại"));
                        } catch (Exception e) {
                            errors.add(createErrorResponse(profile, cccd, course.getName(), "Lỗi hệ thống: " + e.getMessage()));
                        }
                    }
                }
                
                processed++;
                job.setProcessedRows(processed);
            }

            job.setErrors(errors);
            if (errors.isEmpty()) {
                job.setStatus("Completed");
            } else if (errors.size() < cccdList.size() * courses.size()) {
                job.setStatus("Partial_Success");
            } else {
                job.setStatus("Failed");
            }

        } catch (Exception e) {
            log.error("Lỗi khi xử lý file Excel bất đồng bộ", e);
            job.setStatus("Failed");
            job.getErrors().add(createErrorResponse(null, "HỆ THỐNG", "Lỗi nghiêm trọng: " + e.getMessage()));
        }
    }

    private List<String> extractCccdFromExcel(MultipartFile file) {
        List<String> cccdList = new ArrayList<>();
        try (InputStream is = file.getInputStream()) {
            com.alibaba.excel.EasyExcel.read(is, new com.alibaba.excel.event.AnalysisEventListener<Map<Integer, String>>() {
                private int cccdColumnIndex = -1;

                @Override
                public void invokeHeadMap(Map<Integer, String> headMap, com.alibaba.excel.context.AnalysisContext context) {
                    for (Map.Entry<Integer, String> entry : headMap.entrySet()) {
                        if (entry.getValue() != null && entry.getValue().trim().equalsIgnoreCase("Số CCCD")) {
                            cccdColumnIndex = entry.getKey();
                            break;
                        }
                    }
                    if (cccdColumnIndex == -1) {
                        throw new IllegalArgumentException("Không tìm thấy cột 'Số CCCD' ở dòng đầu tiên của file Excel. Vui lòng kiểm tra lại template.");
                    }
                }

                @Override
                public void invoke(Map<Integer, String> data, com.alibaba.excel.context.AnalysisContext context) {
                    if (cccdColumnIndex != -1) {
                        String cccd = data.get(cccdColumnIndex);
                        if (cccd != null && !cccd.trim().isEmpty()) {
                            String trimmed = cccd.trim();
                            if (trimmed.matches("\\d+") && trimmed.length() < 12) {
                                trimmed = String.format("%012d", Long.parseLong(trimmed));
                            }
                            if (!cccdList.contains(trimmed)) {
                                cccdList.add(trimmed);
                            }
                        }
                    }
                }

                @Override
                public void doAfterAllAnalysed(com.alibaba.excel.context.AnalysisContext context) {
                    // Do nothing
                }
            }).sheet(0).doRead();
        } catch (com.alibaba.excel.exception.ExcelAnalysisException e) {
            log.error("Lỗi phân tích file Excel", e);
            if (e.getCause() instanceof IllegalArgumentException) {
                throw (IllegalArgumentException) e.getCause();
            }
            throw new RuntimeException("Lỗi đọc file Excel: " + e.getMessage());
        } catch (Exception e) {
            log.error("Lỗi khi đọc file Excel", e);
            throw new RuntimeException("Lỗi đọc file Excel: " + e.getMessage());
        }
        return cccdList;
    }

    private List<LearnerProgressResultResponse> processProgressUpdate(Long progressSettingId, List<Long> courseIds, List<String> cccdList) {
        List<LearnerProgressResultResponse> results = new ArrayList<>();

        LearningProgressSetting setting = settingRepository.findById(progressSettingId).orElse(null);
        if (setting == null) {
            throw new IllegalArgumentException("Không tìm thấy Loại tiến độ học");
        }

        List<Course> courses = courseRepository.findAllById(courseIds);
        if (courses.isEmpty()) {
            throw new IllegalArgumentException("Không tìm thấy Hạng học nào");
        }

        List<LearnerProfile> profiles = learnerProfileRepository.findByCccdNumberIn(cccdList);
        Map<String, LearnerProfile> profileMap = profiles.stream()
                .collect(Collectors.toMap(LearnerProfile::getCccdNumber, Function.identity()));

        for (String cccd : cccdList) {
            LearnerProfile profile = profileMap.get(cccd);
            if (profile == null) {
                results.add(createErrorResponse(null, cccd, "Học viên không tồn tại hoặc CCCD sai"));
                continue;
            }
            if (profile.getUser() != null && profile.getUser().getStatus() != vn.sep490.backend.enums.UserStatus.ACTIVE) {
                results.add(createErrorResponse(profile, cccd, "Học viên không ở trạng thái ACTIVE"));
                continue;
            }

            for (Course course : courses) {
                try {
                    transactionTemplate.execute(status -> {
                        boolean isEnrolled = enrollmentRepository.existsByLearnerAndCourse(
                                profile.getUser(), course);
                        if (!isEnrolled) {
                            results.add(createErrorResponse(profile, cccd, course.getName(), "Học viên chưa đăng ký hạng học này"));
                            return false;
                        }

                        boolean exists = learnerProgressRepository.existsByLearnerProfileLearnerProfileIdAndCourseCourseIdAndProgressSettingProgressSettingId(
                                profile.getLearnerProfileId(), course.getCourseId(), progressSettingId);
                        if (exists) {
                            results.add(createErrorResponse(profile, cccd, course.getName(), "Tiến độ học này đã được cập nhật trước đó"));
                            return false;
                        }

                        LearnerProgress progress = LearnerProgress.builder()
                                .learnerProfile(profile)
                                .course(course)
                                .progressSetting(setting)
                                .build();
                        learnerProgressRepository.saveAndFlush(progress);
                        return true;
                    });
                } catch (OptimisticLockingFailureException | org.springframework.dao.DataIntegrityViolationException e) {
                    results.add(createErrorResponse(profile, cccd, course.getName(), "Dữ liệu đã bị thay đổi bởi người khác, vui lòng kiểm tra lại"));
                } catch (Exception e) {
                    results.add(createErrorResponse(profile, cccd, course.getName(), "Lỗi hệ thống: " + e.getMessage()));
                }
            }
        }

        return results;
    }

    private LearnerProgressResultResponse createErrorResponse(LearnerProfile profile, String cccd, String reason) {
        return createErrorResponse(profile, cccd, "Không xác định", reason);
    }

    private LearnerProgressResultResponse createErrorResponse(LearnerProfile profile, String cccd, String courseName, String reason) {
        if (profile == null || profile.getUser() == null) {
            return new LearnerProgressResultResponse(
                    null, cccd, "Không xác định", "Không xác định", courseName, false, reason
            );
        }
        return new LearnerProgressResultResponse(
                profile.getPhotoUrl(),
                cccd,
                profile.getUser().getFullName(),
                profile.getUser().getPhone(),
                courseName,
                false,
                reason
        );
    }
}
