package vn.sep490.backend.service;

import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.request.BatchLearnerRequest;
import vn.sep490.backend.dto.request.BatchLockRequest;
import vn.sep490.backend.dto.request.BatchRequest;
import vn.sep490.backend.dto.request.BatchReviewRequest;
import vn.sep490.backend.dto.response.BatchResponse;
import vn.sep490.backend.dto.response.PageResponse;

import java.util.List;

public interface BatchService {

    // ─── UC-07: Request Class Creation ─────────────────────────────────
    BatchResponse createBatch(BatchRequest request);

    // ─── UC-08: View and Manage Class List ─────────────────────────────
    PageResponse<BatchResponse> getBatches(Pageable pageable, String search, String status, Long courseId, Boolean hasPendingUpdate);
    BatchResponse getBatchById(Long batchId);
    void deleteDraft(Long batchId);

    // ─── UC-07 Alt-3: Recall Approval ──────────────────────────────────
    void cancelApproval(Long batchId);

    // ─── UC-09: Request Class Metadata Update ──────────────────────────
    BatchResponse updateBatchMetadata(Long batchId, BatchRequest request);
    void cancelUpdateRequest(Long batchId);

    // ─── UC-10: Update Class Learners ──────────────────────────────────
    BatchResponse addLearners(Long batchId, BatchLearnerRequest request);
    BatchResponse removeLearner(Long batchId, Long learnerCourseId);
    PageResponse<vn.sep490.backend.dto.response.LearnerSearchResponse> getEligibleLearners(Long batchId, Pageable pageable, String search);
    List<vn.sep490.backend.dto.response.LearnerSearchResponse> getBatchLearners(Long batchId);
    byte[] exportBatchLearnersToExcel(Long batchId);

    // ─── UC-11: Lock Class ─────────────────────────────────────────────
    BatchResponse lockBatch(Long batchId, BatchLockRequest request);

    // ─── UC-12: Process Class Approvals ────────────────────────────────
    PageResponse<BatchResponse> getPendingApprovals(Pageable pageable, String type);
    BatchResponse reviewBatch(Long batchId, BatchReviewRequest request);
}
