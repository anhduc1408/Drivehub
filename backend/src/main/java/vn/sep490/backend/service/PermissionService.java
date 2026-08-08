package vn.sep490.backend.service;

import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.request.PermissionRequest;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.PermissionResponse;

public interface PermissionService {
    PermissionResponse create(PermissionRequest request);
    PermissionResponse update(String name, PermissionRequest request);
    void delete(String name);
    PageResponse<PermissionResponse> getAll(Pageable pageable);
    PermissionResponse getByName(String name);
}