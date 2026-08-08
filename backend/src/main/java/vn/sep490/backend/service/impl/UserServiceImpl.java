package vn.sep490.backend.service.impl;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import vn.sep490.backend.constant.PredefinedRole;
import vn.sep490.backend.dto.request.UserCreationRequest;
import vn.sep490.backend.dto.request.UserUpdateRequest;
import vn.sep490.backend.dto.request.UserRolesUpdateRequest;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.UserResponse;
import vn.sep490.backend.dto.response.RoleResponse;
import vn.sep490.backend.dto.response.PermissionResponse;
import vn.sep490.backend.entity.Role;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.repository.RoleRepository;
import vn.sep490.backend.repository.UserRepository;
import org.springframework.cache.CacheManager;
import vn.sep490.backend.service.OtpService;
import vn.sep490.backend.service.UserService;
import vn.sep490.backend.enums.UserStatus;

import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class UserServiceImpl implements UserService {

    UserRepository userRepository;
    RoleRepository roleRepository;
    PasswordEncoder passwordEncoder;
    OtpService otpService;
    CacheManager cacheManager;

    @Override
    @PreAuthorize("hasRole('OWNER')")
    public UserResponse create(UserCreationRequest request) {
        validatePasswordMatch(request.getPassword(), request.getConfirmPassword());
        checkUserExists(request.getEmail(), request.getPhone());
        validateRoles(request.getRoles());
        otpService.verifyOtp(request.getEmail(), request.getOtpCode());

        Set<Role> roles = new HashSet<>();
        if (request.getRoles() != null && !request.getRoles().isEmpty()) {
            roles = new HashSet<>(roleRepository.findAllById(request.getRoles()));
        }

        User user = User.builder()
                .email(request.getEmail())
                .phone(request.getPhone())
                .password(passwordEncoder.encode(request.getPassword()))
                .fullName(extractFullNameFromEmail(request.getEmail())) // Mặc định từ email
                .roles(roles)
                .build();

        return mapToResponse(userRepository.save(user));
    }

    @Override
    public UserResponse register(UserCreationRequest request) {
        validatePasswordMatch(request.getPassword(), request.getConfirmPassword());
        checkUserExists(request.getEmail(), request.getPhone());

        otpService.verifyOtp(request.getEmail(), request.getOtpCode());

        Role defaultRole = roleRepository.findById(PredefinedRole.USER_ROLE)
                .orElseThrow(() -> new AppException(ErrorCode.ROLE_NOT_EXISTED));

        User user = User.builder()
                .email(request.getEmail())
                .phone(request.getPhone())
                .password(passwordEncoder.encode(request.getPassword()))
                .fullName(extractFullNameFromEmail(request.getEmail()))
                .roles(Set.of(defaultRole))
                .build();

        return mapToResponse(userRepository.save(user));
    }

    @Override
    public UserResponse update(int id, UserUpdateRequest request) {
        var context = org.springframework.security.core.context.SecurityContextHolder.getContext();
        String currentEmail = context.getAuthentication().getName();
        boolean isOwner = context.getAuthentication().getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_OWNER"));

        User user = userRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        if (!isOwner && !user.getEmail().equalsIgnoreCase(currentEmail)) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }

        String oldEmail = user.getEmail();

        if (request.getEmail() != null && !request.getEmail().equals(user.getEmail())) {
            if (!isOwner) {
                throw new AppException(ErrorCode.UNAUTHORIZED);
            }
            if (userRepository.existsByEmail(request.getEmail())) {
                throw new AppException(ErrorCode.USER_EXISTED);
            }
            user.setEmail(request.getEmail());
        }

        if (request.getPhone() != null && !request.getPhone().equals(user.getPhone())) {
            if (userRepository.existsByPhone(request.getPhone())) {
                throw new AppException(ErrorCode.USER_EXISTED);
            }
            user.setPhone(request.getPhone());
        }

        if (request.getPassword() != null && !request.getPassword().isEmpty()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }

        if (request.getFullName() != null)
            user.setFullName(request.getFullName());

        if (request.getAddress() != null) {
            user.setAddress(request.getAddress());
            // Extract latitude and longitude using regex
            java.util.regex.Pattern pattern = java.util.regex.Pattern
                    .compile("(-?\\d+\\.\\d+)\\s*,\\s*(-?\\d+\\.\\d+)");
            java.util.regex.Matcher matcher = pattern.matcher(request.getAddress());
            if (matcher.find()) {
                user.setLatitude(new java.math.BigDecimal(matcher.group(1)));
                user.setLongitude(new java.math.BigDecimal(matcher.group(2)));
            }
        }

        if (request.getLatitude() != null) {
            user.setLatitude(request.getLatitude());
        }

        if (request.getLongitude() != null) {
            user.setLongitude(request.getLongitude());
        }

        if (request.getDob() != null)
            user.setDob(request.getDob());
        if (request.getAvatarUrl() != null)
            user.setAvatarUrl(request.getAvatarUrl());
        if (request.getGender() != null)
            user.setGender(request.getGender());

        User updatedUser = userRepository.save(user);
        var userCache = cacheManager.getCache("users");
        if (userCache != null) {
            userCache.evict(oldEmail);
            userCache.evict(updatedUser.getEmail());
        }
        return mapToResponse(updatedUser);
    }

    @Override
    @PreAuthorize("hasRole('OWNER')")
    public UserResponse updateRoles(int id, UserRolesUpdateRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        validateRoles(request.getRoles());

        Set<Role> currentRoles = user.getRoles();
        if (currentRoles == null) {
            currentRoles = new HashSet<>();
        }

        Set<String> editableRoleNames = Set.of(
                PredefinedRole.USER_ROLE,
                PredefinedRole.MANAGER_ROLE,
                PredefinedRole.SALE_ROLE,
                PredefinedRole.INSTRUCTOR_ROLE);

        Set<Role> rolesToKeep = currentRoles.stream()
                .filter(role -> !editableRoleNames.contains(role.getName()))
                .collect(Collectors.toSet());

        Set<Role> newRoles = new HashSet<>(roleRepository.findAllById(request.getRoles()));

        Set<Role> finalRoles = new HashSet<>();
        finalRoles.addAll(rolesToKeep);
        finalRoles.addAll(newRoles);

        user.setRoles(finalRoles);

        User updatedUser = userRepository.save(user);
        var userCache = cacheManager.getCache("users");
        if (userCache != null) {
            userCache.evict(updatedUser.getEmail());
        }
        return mapToResponse(updatedUser);
    }

    @Override
    @PreAuthorize("hasRole('OWNER')")
    public void delete(int id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        user.setIsActive(false);
        User updatedUser = userRepository.save(user);
        var userCache = cacheManager.getCache("users");
        if (userCache != null) {
            userCache.evict(updatedUser.getEmail());
        }
    }

    @Override
    @PreAuthorize("hasRole('OWNER')")
    public UserResponse deactivate(int id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        var context = SecurityContextHolder.getContext();
        String currentEmail = context.getAuthentication().getName();
        if (user.getEmail().equalsIgnoreCase(currentEmail)) {
            throw new AppException(ErrorCode.CANNOT_INACTIVATE_SELF);
        }

        if (user.getStatus() == UserStatus.INACTIVE) {
            throw new AppException(ErrorCode.USER_ALREADY_INACTIVE);
        }

        user.setStatus(UserStatus.INACTIVE);
        user.setIsActive(false);

        User updatedUser = userRepository.save(user);
        var userCache = cacheManager.getCache("users");
        if (userCache != null) {
            userCache.evict(updatedUser.getEmail());
        }
        return mapToResponse(updatedUser);
    }

    @Override
    @PreAuthorize("hasRole('OWNER')")
    public UserResponse activate(int id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        if (user.getStatus() == UserStatus.ACTIVE) {
            throw new AppException(ErrorCode.USER_ALREADY_ACTIVE);
        }

        user.setStatus(UserStatus.ACTIVE);
        user.setIsActive(true);

        User updatedUser = userRepository.save(user);
        var userCache = cacheManager.getCache("users");
        if (userCache != null) {
            userCache.evict(updatedUser.getEmail());
        }
        return mapToResponse(updatedUser);
    }

    @Override
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER')")
    public PageResponse<UserResponse> getAll(String role, org.springframework.data.domain.Pageable pageable) {
        org.springframework.data.domain.Page<User> page;
        if (role != null && !role.trim().isEmpty()) {
            page = userRepository.findAllByRoleName(role, pageable);
        } else {
            page = userRepository.findAll(pageable);
        }
        PageResponse<UserResponse> response = new PageResponse<>();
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
    @PreAuthorize("hasRole('OWNER')")
    public UserResponse getById(int id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        return mapToResponse(user);
    }

    @Override
    public UserResponse getMyInfo() {
        var context = SecurityContextHolder.getContext();
        String email = context.getAuthentication().getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        return mapToResponse(user);
    }

    @Override
    public java.util.List<UserResponse> getInstructors() {
        java.util.List<User> instructors = userRepository.findUsersByRoleName("INSTRUCTOR");
        return instructors.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    private void validatePasswordMatch(String password, String confirmPassword) {
        if (password == null || !password.equals(confirmPassword)) {
            throw new AppException(ErrorCode.PASSWORD_NOT_MATCH);
        }
    }

    private void validateRoles(Set<String> roles) {
        if (roles == null || roles.isEmpty()) {
            throw new AppException(ErrorCode.ROLE_REQUIRED);
        }

        Set<String> allowedRoles = Set.of(
                PredefinedRole.USER_ROLE,
                PredefinedRole.MANAGER_ROLE,
                PredefinedRole.SALE_ROLE,
                PredefinedRole.INSTRUCTOR_ROLE);

        if (!allowedRoles.containsAll(roles)) {
            throw new AppException(ErrorCode.ROLE_NOT_EXISTED);
        }

        if (roles.contains(PredefinedRole.USER_ROLE) && roles.size() > 1) {
            throw new AppException(ErrorCode.INVALID_ROLE_COMBINATION);
        }
    }

    private void checkUserExists(String email, String phone) {
        if (userRepository.existsByEmail(email) || userRepository.existsByPhone(phone)) {
            throw new AppException(ErrorCode.USER_EXISTED);
        }
    }

    private String extractFullNameFromEmail(String email) {
        if (email != null && email.contains("@")) {
            return email.substring(0, email.indexOf("@"));
        }
        return "New User";
    }

    private UserResponse mapToResponse(User user) {
        Set<RoleResponse> roleResponses = null;
        if (user.getRoles() != null) {
            roleResponses = user.getRoles().stream()
                    .map(role -> {
                        Set<PermissionResponse> permissionResponses = null;
                        if (role.getPermissions() != null) {
                            permissionResponses = role.getPermissions().stream()
                                    .map(permission -> PermissionResponse.builder()
                                            .name(permission.getName())
                                            .description(permission.getDescription())
                                            .isActive(permission.getIsActive())
                                            .build())
                                    .collect(Collectors.toSet());
                        }
                        return RoleResponse.builder()
                                .name(role.getName())
                                .description(role.getDescription())
                                .permissions(permissionResponses)
                                .isActive(role.getIsActive())
                                .build();
                    })
                    .collect(Collectors.toSet());
        }

        return UserResponse.builder()
                .id(user.getUserId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .address(user.getAddress())
                .dob(user.getDob())
                .avatarUrl(user.getAvatarUrl())
                .gender(user.getGender())
                .status(user.getStatus())
                .roles(roleResponses)
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                // .password(user.getPassword()) // NEVER RETURN PASSWORD HASH
                .build();
    }
}