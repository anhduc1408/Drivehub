package vn.sep490.backend.service;

import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.request.ExamLocationRequest;
import vn.sep490.backend.dto.response.ExamLocationResponse;
import vn.sep490.backend.dto.response.PageResponse;

public interface ExamLocationService {
    ExamLocationResponse create(ExamLocationRequest request);
    ExamLocationResponse update(Long id, ExamLocationRequest request);
    ExamLocationResponse toggleStatus(Long id);
    void delete(Long id);
    ExamLocationResponse getById(Long id);
    PageResponse<ExamLocationResponse> getAll(String search, String status, Pageable pageable);
}
