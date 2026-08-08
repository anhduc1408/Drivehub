package vn.sep490.backend.service;

import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.request.PolicyRequest;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.PolicyResponse;

public interface PolicyService {
    PolicyResponse create(PolicyRequest request);
    PolicyResponse update(Long id, PolicyRequest request);
    void delete(Long id);
    PageResponse<PolicyResponse> getAll(Pageable pageable);
    PolicyResponse getById(Long id);
}
