package vn.sep490.backend.service;

import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.request.LeadCreateRequest;
import vn.sep490.backend.dto.request.LeadUpdateRequest;
import vn.sep490.backend.dto.response.LeadResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.enums.LeadStatus;

public interface LeadService {
    PageResponse<LeadResponse> getAssignedLeads(Pageable pageable, String search, LeadStatus status, Long courseId);
    LeadResponse getLeadDetail(Long leadId);
    LeadResponse updateLeadStatus(Long leadId, LeadUpdateRequest request);
    LeadResponse createPublicLead(LeadCreateRequest request);
}
