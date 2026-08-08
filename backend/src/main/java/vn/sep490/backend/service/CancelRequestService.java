package vn.sep490.backend.service;

import org.springframework.data.domain.Page;
import vn.sep490.backend.dto.response.CancelRequestResponse;

public interface CancelRequestService {
    Page<CancelRequestResponse> getPendingRequests(int page, int size);
    Page<CancelRequestResponse> getAllRequests(int page, int size);
    long getPendingCount();
    CancelRequestResponse approveCancelRequest(Long cancelRequestId);
    CancelRequestResponse rejectCancelRequest(Long cancelRequestId, String reason);
}
