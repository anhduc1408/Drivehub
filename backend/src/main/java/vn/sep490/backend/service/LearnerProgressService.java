package vn.sep490.backend.service;

import org.springframework.web.multipart.MultipartFile;
import vn.sep490.backend.dto.request.LearnerProgressManualRequest;
import vn.sep490.backend.dto.response.LearnerProgressResultResponse;

import java.util.List;

import vn.sep490.backend.dto.response.BulkJobResponse;

public interface LearnerProgressService {
    List<LearnerProgressResultResponse> updateManualProgress(LearnerProgressManualRequest request);
    BulkJobResponse updateBulkProgress(Long progressSettingId, List<Long> courseIds, MultipartFile file);
    BulkJobResponse getBulkJobStatus(String jobId);
}
