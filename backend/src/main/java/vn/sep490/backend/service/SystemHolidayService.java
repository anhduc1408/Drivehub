package vn.sep490.backend.service;

import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.request.SystemHolidayRequest;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.SystemHolidayResponse;

public interface SystemHolidayService {
    SystemHolidayResponse create(SystemHolidayRequest request);
    SystemHolidayResponse update(Long id, SystemHolidayRequest request);
    void delete(Long id);
    PageResponse<SystemHolidayResponse> getAll(Pageable pageable);
    SystemHolidayResponse getById(Long id);
}
