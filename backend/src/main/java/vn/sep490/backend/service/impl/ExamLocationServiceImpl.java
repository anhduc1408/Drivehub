package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.ExamLocationRequest;
import vn.sep490.backend.dto.response.ExamLocationResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.entity.ExamLocation;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.enums.ExamLocationStatus;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.ExamLocationMapper;
import vn.sep490.backend.repository.ExamLocationRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.service.ExamLocationService;

import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class ExamLocationServiceImpl implements ExamLocationService {

    private final ExamLocationRepository examLocationRepository;
    private final UserRepository userRepository;
    private final ExamLocationMapper examLocationMapper;

    private User getCurrentUser() {
        String currentEmail = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(currentEmail)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }

    @Override
    @PreAuthorize("hasRole('MANAGER')")
    public ExamLocationResponse create(ExamLocationRequest request) {
        log.info("Creating exam location with name: {}", request.name());

        if (examLocationRepository.existsByNameAndIsActiveTrue(request.name().trim())) {
            throw new AppException(ErrorCode.EXAM_LOCATION_EXISTED);
        }

        // Validate Map URL
        if (request.googleMapUrl() != null && !request.googleMapUrl().isBlank()) {
            String regex = "^(https?:\\/\\/)?(www\\.)?(google\\.com\\/maps|maps\\.app\\.goo\\.gl)\\/.*$";
            if (!request.googleMapUrl().matches(regex)) {
                throw new AppException(ErrorCode.EXAM_LOCATION_MAP_URL_INVALID);
            }
        }

        ExamLocation entity = examLocationMapper.toEntity(request);
        entity.setStatus(ExamLocationStatus.ACTIVE);
        entity.setIsActive(true);

        ExamLocation saved = examLocationRepository.save(entity);
        User currentUser = getCurrentUser();
        log.info("Manager [{}] đã tạo sân thi [{}]", currentUser.getUserId(), saved.getName());

        return examLocationMapper.toResponse(saved);
    }

    @Override
    @PreAuthorize("hasRole('MANAGER')")
    public ExamLocationResponse update(Long id, ExamLocationRequest request) {
        log.info("Updating exam location ID: {}", id);

        ExamLocation entity = examLocationRepository.findByExamLocationIdAndIsActiveTrue(id)
                .orElseThrow(() -> new AppException(ErrorCode.EXAM_LOCATION_NOT_FOUND));

        if (entity.getStatus() == ExamLocationStatus.ARCHIVED) {
            throw new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION); // Archived cannot be modified
        }

        // Validate Name Uniqueness
        if (request.name() != null && !request.name().trim().equalsIgnoreCase(entity.getName())) {
            if (examLocationRepository.existsByNameAndExamLocationIdNotAndIsActiveTrue(request.name().trim(), id)) {
                throw new AppException(ErrorCode.EXAM_LOCATION_EXISTED);
            }
        }

        // Validate Map URL
        if (request.googleMapUrl() != null && !request.googleMapUrl().isBlank()) {
            String regex = "^(https?:\\/\\/)?(www\\.)?(google\\.com\\/maps|maps\\.app\\.goo\\.gl)\\/.*$";
            if (!request.googleMapUrl().matches(regex)) {
                throw new AppException(ErrorCode.EXAM_LOCATION_MAP_URL_INVALID);
            }
        }

        examLocationMapper.updateEntityFromRequest(request, entity);
        ExamLocation saved = examLocationRepository.save(entity);

        User currentUser = getCurrentUser();
        log.info("Manager [{}] đã cập nhật sân thi [{}]", currentUser.getUserId(), saved.getName());

        return examLocationMapper.toResponse(saved);
    }

    @Override
    @PreAuthorize("hasRole('MANAGER')")
    public ExamLocationResponse toggleStatus(Long id) {
        log.info("Toggling status for exam location ID: {}", id);

        ExamLocation entity = examLocationRepository.findByExamLocationIdAndIsActiveTrue(id)
                .orElseThrow(() -> new AppException(ErrorCode.EXAM_LOCATION_NOT_FOUND));

        if (entity.getStatus() == ExamLocationStatus.ARCHIVED) {
            throw new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION);
        }

        ExamLocationStatus nextStatus = entity.getStatus() == ExamLocationStatus.ACTIVE 
                ? ExamLocationStatus.INACTIVE 
                : ExamLocationStatus.ACTIVE;
        
        entity.setStatus(nextStatus);
        ExamLocation saved = examLocationRepository.save(entity);

        User currentUser = getCurrentUser();
        log.info("Manager [{}] đã thay đổi trạng thái sân thi [{}] thành [{}]", 
                currentUser.getUserId(), saved.getName(), nextStatus);

        return examLocationMapper.toResponse(saved);
    }

    @Override
    @PreAuthorize("hasRole('MANAGER')")
    public void delete(Long id) {
        log.info("Soft deleting exam location ID: {}", id);

        ExamLocation entity = examLocationRepository.findByExamLocationIdAndIsActiveTrue(id)
                .orElseThrow(() -> new AppException(ErrorCode.EXAM_LOCATION_NOT_FOUND));

        entity.setStatus(ExamLocationStatus.ARCHIVED);
        entity.setIsActive(false);
        
        examLocationRepository.save(entity);

        User currentUser = getCurrentUser();
        log.info("Manager [{}] đã xóa sân thi [{}]", currentUser.getUserId(), entity.getName());
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public ExamLocationResponse getById(Long id) {
        log.info("Fetching exam location ID: {}", id);

        ExamLocation entity = examLocationRepository.findByExamLocationIdAndIsActiveTrue(id)
                .orElseThrow(() -> new AppException(ErrorCode.EXAM_LOCATION_NOT_FOUND));

        return examLocationMapper.toResponse(entity);
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public PageResponse<ExamLocationResponse> getAll(String search, String status, Pageable pageable) {
        log.info("Fetching all exam locations with search: {}, status: {}", search, status);

        Page<ExamLocation> page;
        boolean hasSearch = search != null && !search.trim().isBlank();
        boolean hasStatus = status != null && !status.trim().isBlank();

        if (hasSearch && hasStatus) {
            ExamLocationStatus locationStatus = ExamLocationStatus.valueOf(status.trim().toUpperCase());
            page = examLocationRepository.findAllByNameContainingIgnoreCaseOrAddressContainingIgnoreCaseAndStatusAndIsActiveTrue(
                    search.trim(), search.trim(), locationStatus, pageable
            );
        } else if (hasSearch) {
            page = examLocationRepository.findAllByNameContainingIgnoreCaseOrAddressContainingIgnoreCaseAndIsActiveTrue(
                    search.trim(), search.trim(), pageable
            );
        } else if (hasStatus) {
            ExamLocationStatus locationStatus = ExamLocationStatus.valueOf(status.trim().toUpperCase());
            page = examLocationRepository.findAllByStatusAndIsActiveTrue(locationStatus, pageable);
        } else {
            page = examLocationRepository.findAllByIsActiveTrue(pageable);
        }

        PageResponse<ExamLocationResponse> response = new PageResponse<>();
        response.setPageNumber(page.getNumber() + 1);
        response.setPageSize(page.getSize());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setData(page.getContent().stream()
                .map(examLocationMapper::toResponse)
                .collect(Collectors.toList()));

        return response;
    }
}
