package vn.sep490.backend.service;

import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.request.RuleRequest;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.RuleResponse;

public interface RuleService {
    RuleResponse create(RuleRequest request);
    RuleResponse update(Long id, RuleRequest request);
    void delete(Long id);
    PageResponse<RuleResponse> getAll(Pageable pageable);
    RuleResponse getById(Long id);
}
