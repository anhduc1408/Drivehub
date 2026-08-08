package vn.sep490.backend.service.impl;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import vn.sep490.backend.dto.request.RoleRequest;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.PermissionResponse;
import vn.sep490.backend.dto.response.RoleResponse;
import vn.sep490.backend.entity.Permission;
import vn.sep490.backend.entity.Role;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.repository.PermissionRepository;
import vn.sep490.backend.repository.RoleRepository;
import vn.sep490.backend.service.RoleService;

import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class RoleServiceImpl implements RoleService {

    RoleRepository roleRepository;
    PermissionRepository permissionRepository;

    @Override
    @PreAuthorize("hasRole('OWNER')")
    public RoleResponse create(RoleRequest request) {
        if (roleRepository.existsById(request.getName())) {
            throw new AppException(ErrorCode.ROLE_EXISTED);
        }

        Set<Permission> permissions = new HashSet<>();
        if (request.getPermissions() != null) {
            permissions = new HashSet<>(permissionRepository.findAllById(request.getPermissions()));
        }

        Role role = Role.builder()
                .name(request.getName())
                .description(request.getDescription())
                .permissions(permissions)
                .build();

        return mapToResponse(roleRepository.save(role));
    }

    @Override
    @PreAuthorize("hasRole('OWNER')")
    public RoleResponse update(String name, RoleRequest request) {
        Role role = roleRepository.findById(name)
                .orElseThrow(() -> new AppException(ErrorCode.ROLE_NOT_EXISTED));

        role.setDescription(request.getDescription());
        
        if (request.getPermissions() != null) {
            Set<Permission> permissions = new HashSet<>(permissionRepository.findAllById(request.getPermissions()));
            role.setPermissions(permissions);
        }

        return mapToResponse(roleRepository.save(role));
    }

    @Override
    @PreAuthorize("hasRole('OWNER')")
    public void delete(String name) {
        Role role = roleRepository.findById(name)
                .orElseThrow(() -> new AppException(ErrorCode.ROLE_NOT_EXISTED));

        // Soft delete
        role.setIsActive(false);
        roleRepository.save(role);
    }

    @Override
    public PageResponse<RoleResponse> getAll(org.springframework.data.domain.Pageable pageable) {
        var page = roleRepository.findAll(pageable);
        PageResponse<RoleResponse> response = new PageResponse<>();
        response.setPageNumber(page.getNumber() + 1); // 1-based usually, or keep as is? Let's use getNumber() + 1 for 1-based, or just getNumber() depending on convention. We'll use getNumber() + 1 for frontend friendliness
        response.setPageSize(page.getSize());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setData(page.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList()));
        return response;
    }

    @Override
    public RoleResponse getByName(String name) {
        Role role = roleRepository.findById(name)
                .orElseThrow(() -> new AppException(ErrorCode.ROLE_NOT_EXISTED));
        return mapToResponse(role);
    }

    private RoleResponse mapToResponse(Role role) {
        Set<PermissionResponse> permissionResponses = null;
        if (role.getPermissions() != null) {
            permissionResponses = role.getPermissions().stream()
                    .map(permission -> PermissionResponse.builder()
                            .name(permission.getName())
                            .description(permission.getDescription())
                            .isActive(permission.getIsActive())
                            .createdAt(permission.getCreatedAt())
                            .updatedAt(permission.getUpdatedAt())
                            .createdBy(permission.getCreatedBy())
                            .updatedBy(permission.getUpdatedBy())
                            .build())
                    .collect(Collectors.toSet());
        }

        return RoleResponse.builder()
                .name(role.getName())
                .description(role.getDescription())
                .permissions(permissionResponses)
                .isActive(role.getIsActive())
                .createdAt(role.getCreatedAt())
                .updatedAt(role.getUpdatedAt())
                .createdBy(role.getCreatedBy())
                .updatedBy(role.getUpdatedBy())
                .build();
    }
}