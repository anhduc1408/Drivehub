package vn.sep490.backend.service;

import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.request.ComplaintRequestDto;
import vn.sep490.backend.dto.response.ComplaintResponseDto;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.enums.RequestStatus;

public interface ComplaintService {
    ComplaintResponseDto createComplaint(ComplaintRequestDto dto);
    PageResponse<ComplaintResponseDto> getMyComplaints(Pageable pageable);
    PageResponse<ComplaintResponseDto> getAllComplaints(Pageable pageable, RequestStatus status);
    ComplaintResponseDto approveComplaint(Long id, vn.sep490.backend.dto.request.ProcessComplaintRequestDto dto);
    ComplaintResponseDto rejectComplaint(Long id, vn.sep490.backend.dto.request.ProcessComplaintRequestDto dto);
}
