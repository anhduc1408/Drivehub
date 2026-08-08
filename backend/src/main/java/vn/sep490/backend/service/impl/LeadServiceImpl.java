package vn.sep490.backend.service.impl;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.LeadCreateRequest;
import vn.sep490.backend.dto.request.LeadUpdateRequest;
import vn.sep490.backend.dto.response.LeadHistoryEntry;
import vn.sep490.backend.dto.response.LeadResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.entity.Course;
import vn.sep490.backend.entity.Lead;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.enums.LeadStatus;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.repository.CourseRepository;
import vn.sep490.backend.repository.LeadRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.service.LeadService;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class LeadServiceImpl implements LeadService {

    private final LeadRepository leadRepository;
    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final ObjectMapper objectMapper;

    private User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new AccessDeniedException("Chưa xác thực");
        }
        return userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<LeadResponse> getAssignedLeads(Pageable pageable, String search, LeadStatus status, Long courseId) {
        User currentUser = getCurrentUser();

        // Enforce pageable sorted by newest creation date descending
        int size = Math.min(pageable.getPageSize(), 50);
        Sort sortBy = Sort.by(Sort.Direction.DESC, "createdAt");
        Pageable effectivePageable = PageRequest.of(pageable.getPageNumber(), size, sortBy);

        Page<Lead> page = leadRepository.findBySaleAndFilters(
                currentUser.getUserId(),
                status,
                courseId,
                search,
                effectivePageable
        );

        return createPageResponse(page);
    }

    @Override
    @Transactional(readOnly = true)
    public LeadResponse getLeadDetail(Long leadId) {
        User currentUser = getCurrentUser();
        Lead lead = leadRepository.findById(leadId)
                .orElseThrow(() -> new AppException(ErrorCode.LEAD_NOT_FOUND));

        // Enforce BR-34: A Sale representative can only access leads explicitly assigned to them
        if (lead.getAssignTo() == null || lead.getAssignTo().getUserId() != currentUser.getUserId()) {
            throw new AppException(ErrorCode.LEAD_ACCESS_DENIED);
        }

        return mapToResponse(lead);
    }

    @Override
    public LeadResponse updateLeadStatus(Long leadId, LeadUpdateRequest request) {
        User currentUser = getCurrentUser();
        Lead lead = leadRepository.findById(leadId)
                .orElseThrow(() -> new AppException(ErrorCode.LEAD_NOT_FOUND));

        // Enforce BR-34 Data Isolation
        if (lead.getAssignTo() == null || lead.getAssignTo().getUserId() != currentUser.getUserId()) {
            throw new AppException(ErrorCode.LEAD_ACCESS_DENIED);
        }

        LeadStatus oldStatus = lead.getStatus();
        LeadStatus newStatus = request.getStatus();

        // Enforce BR-35: Reversion Constraint (once away from NEW, cannot revert to NEW)
        if (oldStatus != LeadStatus.NEW && newStatus == LeadStatus.NEW) {
            throw new AppException(ErrorCode.LEAD_REVERT_STATUS_NOT_ALLOWED);
        }

        // Exception E1: Note required when marking as late stages (CONVERTED or DEAD)
        if ((newStatus == LeadStatus.CONVERTED || newStatus == LeadStatus.DEAD) &&
                (request.getNote() == null || request.getNote().trim().isEmpty())) {
            throw new AppException(ErrorCode.LEAD_NOTE_REQUIRED);
        }

        // Append to historyLog
        List<LeadHistoryEntry> entries = deserializeHistory(lead.getHistoryLog());
        LeadHistoryEntry newEntry = LeadHistoryEntry.builder()
                .status(newStatus.name())
                .note(request.getNote())
                .createdBy(currentUser.getEmail())
                .creatorName(currentUser.getFullName() != null ? currentUser.getFullName() : currentUser.getEmail())
                .createdAt(LocalDateTime.now().toString())
                .build();
        entries.add(newEntry);
        lead.setHistoryLog(serializeHistory(entries));

        // Update status
        lead.setStatus(newStatus);

        return mapToResponse(leadRepository.save(lead));
    }

    @Override
    public LeadResponse createPublicLead(LeadCreateRequest request) {
        // Spam Protection check
        if (leadRepository.existsByPhoneAndStatus(request.getPhone(), LeadStatus.NEW)) {
            throw new AppException(ErrorCode.LEAD_SPAM_PROTECTION);
        }

        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new AppException(ErrorCode.COURSE_NOT_FOUND));

        // Allocation Algorithm: Find active sale representative with fewest NEW leads
        List<User> sales = userRepository.findUsersByRoleName("SALE");
        User selectedSale = null;
        long minNewLeads = Long.MAX_VALUE;

        for (User sale : sales) {
            long count = leadRepository.countByAssignToUserIdAndStatus(sale.getUserId(), LeadStatus.NEW);
            if (count < minNewLeads) {
                minNewLeads = count;
                selectedSale = sale;
            }
        }

        Lead lead = Lead.builder()
                .name(request.getName())
                .phone(request.getPhone())
                .email(request.getEmail())
                .note(request.getNote())
                .course(course)
                .timeToCall(request.getTimeToCall())
                .status(LeadStatus.NEW)
                .assignTo(selectedSale)
                .build();

        // Initialize historyLog
        List<LeadHistoryEntry> entries = new ArrayList<>();
        LeadHistoryEntry initEntry = LeadHistoryEntry.builder()
                .status(LeadStatus.NEW.name())
                .note(request.getNote() != null ? request.getNote() : "Gửi yêu cầu tư vấn thành công")
                .createdBy("SYSTEM")
                .creatorName("Hệ thống")
                .createdAt(LocalDateTime.now().toString())
                .build();
        entries.add(initEntry);
        lead.setHistoryLog(serializeHistory(entries));

        lead.setIsActive(true);
        return mapToResponse(leadRepository.save(lead));
    }

    private PageResponse<LeadResponse> createPageResponse(Page<Lead> page) {
        PageResponse<LeadResponse> response = new PageResponse<>();
        response.setPageNumber(page.getNumber() + 1);
        response.setPageSize(page.getSize());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setData(page.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList()));
        return response;
    }

    private LeadResponse mapToResponse(Lead lead) {
        return LeadResponse.builder()
                .leadId(lead.getLeadId())
                .name(lead.getName())
                .phone(lead.getPhone())
                .email(lead.getEmail())
                .note(lead.getNote())
                .courseId(lead.getCourse() != null ? lead.getCourse().getCourseId() : null)
                .courseName(lead.getCourse() != null ? lead.getCourse().getName() : null)
                .timeToCall(lead.getTimeToCall())
                .status(lead.getStatus())
                .assignToId(lead.getAssignTo() != null ? lead.getAssignTo().getUserId() : null)
                .assignToName(lead.getAssignTo() != null ? lead.getAssignTo().getFullName() : null)
                .createdAt(lead.getCreatedAt())
                .updatedAt(lead.getUpdatedAt())
                .histories(deserializeHistory(lead.getHistoryLog()))
                .build();
    }

    private List<LeadHistoryEntry> deserializeHistory(String historyLog) {
        if (historyLog == null || historyLog.trim().isEmpty()) {
            return new ArrayList<>();
        }
        try {
            return objectMapper.readValue(historyLog, new TypeReference<List<LeadHistoryEntry>>() {});
        } catch (Exception e) {
            log.error("Failed to deserialize history log: {}", historyLog, e);
            return new ArrayList<>();
        }
    }

    private String serializeHistory(List<LeadHistoryEntry> entries) {
        try {
            return objectMapper.writeValueAsString(entries);
        } catch (Exception e) {
            log.error("Failed to serialize history entries", e);
            return "[]";
        }
    }
}
