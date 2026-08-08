package vn.sep490.backend.service.impl;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import vn.sep490.backend.dto.request.PermissionRequest;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.PermissionResponse;
import vn.sep490.backend.entity.Permission;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.repository.PermissionRepository;
import vn.sep490.backend.service.PermissionService;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class PermissionServiceImpl implements PermissionService {

    PermissionRepository permissionRepository;

    @Override
    @PreAuthorize("hasRole('OWNER')")
    public PermissionResponse create(PermissionRequest request) {
        if (permissionRepository.existsById(request.getName())) {
            throw new AppException(ErrorCode.PERMISSION_EXISTED);
        }

        Permission permission = Permission.builder()
                .name(request.getName())
                .description(request.getDescription())
                .build();
        // Since is_active is default true in AuditModel, we don't need to manually set it.

        return mapToResponse(permissionRepository.save(permission));
    }

    @Override
    @PreAuthorize("hasRole('OWNER')")
    public PermissionResponse update(String name, PermissionRequest request) {
        Permission permission = permissionRepository.findById(name)
                .orElseThrow(() -> new AppException(ErrorCode.PERMISSION_NOT_EXISTED));

        permission.setDescription(request.getDescription());

        return mapToResponse(permissionRepository.save(permission));
    }

    @Override
    @PreAuthorize("hasRole('OWNER')")
    public void delete(String name) {
        Permission permission = permissionRepository.findById(name)
                .orElseThrow(() -> new AppException(ErrorCode.PERMISSION_NOT_EXISTED));

        // Soft delete
        permission.setIsActive(false);
        permissionRepository.save(permission);
    }

    @Override
    public PageResponse<PermissionResponse> getAll(org.springframework.data.domain.Pageable pageable) {
        var page = permissionRepository.findAll(pageable);
        PageResponse<PermissionResponse> response = new PageResponse<>();
        response.setPageNumber(page.getNumber() + 1);
        response.setPageSize(page.getSize());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setData(page.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList()));
        return response;
    }

    @Override
    public PermissionResponse getByName(String name) {
        Permission permission = permissionRepository.findById(name)
                .orElseThrow(() -> new AppException(ErrorCode.PERMISSION_NOT_EXISTED));
        return mapToResponse(permission);
    }

    private PermissionResponse mapToResponse(Permission permission) {
        return PermissionResponse.builder()
                .name(permission.getName())
                .description(permission.getDescription())
                .isActive(permission.getIsActive())
                .createdAt(permission.getCreatedAt())
                .updatedAt(permission.getUpdatedAt())
                .createdBy(permission.getCreatedBy())
                .updatedBy(permission.getUpdatedBy())
                .build();
    }
}