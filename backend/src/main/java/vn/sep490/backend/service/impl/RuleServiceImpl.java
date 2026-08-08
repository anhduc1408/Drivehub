package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.RuleRequest;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.dto.response.RuleResponse;
import vn.sep490.backend.entity.SystemRule;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.repository.SystemRuleRepository;
import vn.sep490.backend.service.RuleService;

import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class RuleServiceImpl implements RuleService {

    private final SystemRuleRepository systemRuleRepository;

    @Override
    @PreAuthorize("hasRole('OWNER')")
    public RuleResponse create(RuleRequest request) {
        if (systemRuleRepository.existsByCodeAndIsActiveTrue(request.getCode())) {
            throw new AppException(ErrorCode.RULE_EXISTED);
        }

        SystemRule rule = SystemRule.builder()
                .code(request.getCode())
                .title(request.getTitle())
                .category(request.getCategory())
                .description(request.getDescription())
                .build();

        rule.setIsActive(true);

        return mapToResponse(systemRuleRepository.save(rule));
    }

    @Override
    @PreAuthorize("hasRole('OWNER')")
    public RuleResponse update(Long id, RuleRequest request) {
        SystemRule rule = systemRuleRepository.findBySystemRuleIdAndIsActiveTrue(id)
                .orElseThrow(() -> new AppException(ErrorCode.RULE_NOT_EXISTED));

        if (!rule.getCode().equals(request.getCode()) &&
                systemRuleRepository.existsByCodeAndIsActiveTrue(request.getCode())) {
            throw new AppException(ErrorCode.RULE_EXISTED);
        }

        rule.setCode(request.getCode());
        rule.setTitle(request.getTitle());
        rule.setCategory(request.getCategory());
        rule.setDescription(request.getDescription());

        return mapToResponse(systemRuleRepository.save(rule));
    }

    @Override
    @PreAuthorize("hasRole('OWNER')")
    public void delete(Long id) {
        SystemRule rule = systemRuleRepository.findBySystemRuleIdAndIsActiveTrue(id)
                .orElseThrow(() -> new AppException(ErrorCode.RULE_NOT_EXISTED));

        rule.setIsActive(false);
        systemRuleRepository.save(rule);
    }

    @Override
    public PageResponse<RuleResponse> getAll(Pageable pageable) {
        Page<SystemRule> page = systemRuleRepository.findAllByIsActiveTrue(pageable);
        PageResponse<RuleResponse> response = new PageResponse<>();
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
    public RuleResponse getById(Long id) {
        SystemRule rule = systemRuleRepository.findBySystemRuleIdAndIsActiveTrue(id)
                .orElseThrow(() -> new AppException(ErrorCode.RULE_NOT_EXISTED));
        return mapToResponse(rule);
    }

    private RuleResponse mapToResponse(SystemRule rule) {
        return RuleResponse.builder()
                .systemRuleId(rule.getSystemRuleId())
                .code(rule.getCode())
                .title(rule.getTitle())
                .category(rule.getCategory())
                .description(rule.getDescription())
                .build();
    }
}
