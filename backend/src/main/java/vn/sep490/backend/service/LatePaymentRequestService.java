// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\service\LatePaymentRequestService.java
package vn.sep490.backend.service;

import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.request.LatePaymentRequestDto;
import vn.sep490.backend.dto.request.RejectLatePaymentRequestDto;
import vn.sep490.backend.dto.response.LatePaymentResponseDto;
import vn.sep490.backend.dto.response.PageResponse;

public interface LatePaymentRequestService {
    LatePaymentResponseDto createRequest(LatePaymentRequestDto dto);
    PageResponse<LatePaymentResponseDto> getMyRequests(Pageable pageable);
    PageResponse<LatePaymentResponseDto> getAllRequests(Pageable pageable);
    LatePaymentResponseDto approveRequest(Long id);
    LatePaymentResponseDto rejectRequest(Long id, RejectLatePaymentRequestDto dto);
}
