package vn.sep490.backend.service;

import vn.sep490.backend.dto.request.OfflinePaymentRequest;
import vn.sep490.backend.dto.response.TuitionResponse;

public interface TuitionService {
    TuitionResponse getMyTuition();
    void submitOfflinePayment(Long planId, OfflinePaymentRequest request);
}
