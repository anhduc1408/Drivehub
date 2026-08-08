// c:/Code/DoAn/backend/src/main/java/vn/sep490/backend/service/DatCompletionService.java
package vn.sep490.backend.service;

import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.request.DatCompletionRequestDto;
import vn.sep490.backend.dto.request.RejectDatRequestDto;
import vn.sep490.backend.dto.response.DatCompletionResponseDto;
import vn.sep490.backend.dto.response.LearnerSearchResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.enums.RequestStatus;

public interface DatCompletionService {
    LearnerSearchResponse searchLearner(String query);
    DatCompletionResponseDto createRequest(DatCompletionRequestDto request);
    PageResponse<DatCompletionResponseDto> getInstructorRequests(Pageable pageable);
    PageResponse<DatCompletionResponseDto> getAllRequests(String search, RequestStatus status, Pageable pageable);
    DatCompletionResponseDto approveRequest(Long id);
    DatCompletionResponseDto rejectRequest(Long id, RejectDatRequestDto dto);
}
