package vn.sep490.backend.service;

import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.request.RoleRequest;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.RoleResponse;

public interface RoleService {
    RoleResponse create(RoleRequest request);
    RoleResponse update(String name, RoleRequest request);
    void delete(String name);
    PageResponse<RoleResponse> getAll(Pageable pageable);
    RoleResponse getByName(String name);
}