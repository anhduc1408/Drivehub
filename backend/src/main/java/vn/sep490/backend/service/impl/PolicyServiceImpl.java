package vn.sep490.backend.service.impl;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import vn.sep490.backend.dto.request.PolicyRequest;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.PolicyResponse;
import vn.sep490.backend.entity.SystemPolicy;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.repository.SystemPolicyRepository;
import vn.sep490.backend.service.PolicyService;

import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PolicyServiceImpl implements PolicyService {

    SystemPolicyRepository systemPolicyRepository;

    @Override
    @PreAuthorize("hasRole('OWNER')")
    public PolicyResponse create(PolicyRequest request) {
        if (systemPolicyRepository.existsByTitleAndIsActiveTrue(request.getTitle())) {
            throw new AppException(ErrorCode.POLICY_EXISTED);
        }

        SystemPolicy policy = SystemPolicy.builder()
                .title(request.getTitle())
                .content(request.getContent())
                .effectiveDate(request.getEffectiveDate())
                .build();
        policy.setIsActive(true);

        return mapToResponse(systemPolicyRepository.save(policy));
    }

    @Override
    @PreAuthorize("hasRole('OWNER')")
    public PolicyResponse update(Long id, PolicyRequest request) {
        SystemPolicy policy = systemPolicyRepository.findBySystemPolicyIdAndIsActiveTrue(id)
                .orElseThrow(() -> new AppException(ErrorCode.POLICY_NOT_EXISTED));

        if (!policy.getTitle().equals(request.getTitle()) &&
                systemPolicyRepository.existsByTitleAndIsActiveTrue(request.getTitle())) {
            throw new AppException(ErrorCode.POLICY_EXISTED);
        }

        policy.setTitle(request.getTitle());
        policy.setContent(request.getContent());
        policy.setEffectiveDate(request.getEffectiveDate());

        return mapToResponse(systemPolicyRepository.save(policy));
    }

    @Override
    @PreAuthorize("hasRole('OWNER')")
    public void delete(Long id) {
        SystemPolicy policy = systemPolicyRepository.findBySystemPolicyIdAndIsActiveTrue(id)
                .orElseThrow(() -> new AppException(ErrorCode.POLICY_NOT_EXISTED));

        policy.setIsActive(false);
        systemPolicyRepository.save(policy);
    }

    @Override
    public PageResponse<PolicyResponse> getAll(Pageable pageable) {
        Page<SystemPolicy> page = systemPolicyRepository.findAllByIsActiveTrue(pageable);
        PageResponse<PolicyResponse> response = new PageResponse<>();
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
    public PolicyResponse getById(Long id) {
        SystemPolicy policy = systemPolicyRepository.findBySystemPolicyIdAndIsActiveTrue(id)
                .orElseThrow(() -> new AppException(ErrorCode.POLICY_NOT_EXISTED));
        return mapToResponse(policy);
    }

    private PolicyResponse mapToResponse(SystemPolicy policy) {
        return PolicyResponse.builder()
                .id(policy.getSystemPolicyId())
                .title(policy.getTitle())
                .content(policy.getContent())
                .effectiveDate(policy.getEffectiveDate())
                .build();
    }
}
