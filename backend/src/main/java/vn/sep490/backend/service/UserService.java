package vn.sep490.backend.service;

import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.request.UserCreationRequest;
import vn.sep490.backend.dto.request.UserUpdateRequest;
import vn.sep490.backend.dto.request.UserRolesUpdateRequest;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.UserResponse;

public interface UserService {
    UserResponse create(UserCreationRequest request);
    UserResponse register(UserCreationRequest request);
    UserResponse update(int id, UserUpdateRequest request);
    UserResponse updateRoles(int id, UserRolesUpdateRequest request);
    void delete(int id);
    UserResponse deactivate(int id);
    UserResponse activate(int id);
    PageResponse<UserResponse> getAll(String role, Pageable pageable);
    UserResponse getById(int id);
    UserResponse getMyInfo();
    java.util.List<UserResponse> getInstructors();
}