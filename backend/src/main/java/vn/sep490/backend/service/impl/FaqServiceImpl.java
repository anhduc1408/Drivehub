package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.FaqAnswerRequest;
import vn.sep490.backend.dto.request.FaqRequest;
import vn.sep490.backend.dto.request.FaqReviewRequest;
import vn.sep490.backend.dto.response.FaqResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.entity.Faq;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.enums.FaqStatus;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.repository.FaqRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.service.FaqService;

import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class FaqServiceImpl implements FaqService {

    private final FaqRepository faqRepository;
    private final UserRepository userRepository;

    @Override
    public FaqResponse create(FaqRequest request) {
        Faq faq = Faq.builder()
                .name(request.getName())
                .question(request.getQuestion())
                .category(request.getCategory())
                .viewCount(0)
                .build();

        // If there's an answer provided initially, we might consider who creates it.
        // For simplicity, a User creates FAQ with PENDING_REVIEW status.
        // If a Manager creates it with an answer, let's allow setting it directly if role matches.
        String currentEmail = SecurityContextHolder.getContext().getAuthentication().getName();
        User currentUser = userRepository.findByEmail(currentEmail).orElse(null);

        boolean isManagerOrOwner = currentUser != null && currentUser.getRoles().stream()
                .anyMatch(r -> r.getName().equals("MANAGER") || r.getName().equals("OWNER"));

        if (isManagerOrOwner && request.getAnswer() != null && !request.getAnswer().isBlank()) {
            faq.setAnswer(request.getAnswer());
            faq.setStatus(FaqStatus.PUBLISHED);
            faq.setAnsweredByManager(currentUser);
        } else {
            faq.setStatus(FaqStatus.PENDING_REVIEW);
        }

        faq.setIsActive(true);
        return mapToResponse(faqRepository.save(faq));
    }

    @Override
    public PageResponse<FaqResponse> getAllPublished(Pageable pageable) {
        Page<Faq> page = faqRepository.findAllByStatusAndIsActiveTrue(FaqStatus.PUBLISHED, pageable);
        return createPageResponse(page);
    }

    @Override
    @PreAuthorize("hasAnyRole('MANAGER', 'OWNER', 'SALE', 'USER')")
    public PageResponse<FaqResponse> getAll(Pageable pageable) {
        Page<Faq> page = faqRepository.findAllByIsActiveTrue(pageable);
        return createPageResponse(page);
    }

    @Override
    public FaqResponse getById(Long id) {
        Faq faq = faqRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.FAQ_NOT_EXISTED));

        if (!faq.getIsActive()) {
            throw new AppException(ErrorCode.FAQ_NOT_EXISTED);
        }

        // Only published ones are generally visible to public, but let's just increment view count
        // and return. Access control on non-published FAQs can be added if strictly needed.
        faq.setViewCount(faq.getViewCount() + 1);
        faq = faqRepository.save(faq);

        return mapToResponse(faq);
    }

    @Override
    @PreAuthorize("hasRole('SALE') or hasRole('OWNER')")
    public FaqResponse reviewFaq(Long id, FaqReviewRequest request) {
        Faq faq = faqRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.FAQ_NOT_EXISTED));

        if (faq.getStatus() != FaqStatus.PENDING_REVIEW) {
            throw new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION); // Could be a more specific error
        }

        String currentEmail = SecurityContextHolder.getContext().getAuthentication().getName();
        User currentUser = userRepository.findByEmail(currentEmail)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        faq.setStatus(request.getStatus()); // REJECTED or PENDING_ANSWER
        faq.setReviewedBySale(currentUser);

        return mapToResponse(faqRepository.save(faq));
    }

    @Override
    @PreAuthorize("hasRole('MANAGER') or hasRole('OWNER')")
    public FaqResponse answerFaq(Long id, FaqAnswerRequest request) {
        Faq faq = faqRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.FAQ_NOT_EXISTED));

        String currentEmail = SecurityContextHolder.getContext().getAuthentication().getName();
        User currentUser = userRepository.findByEmail(currentEmail)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        faq.setAnswer(request.getAnswer());
        faq.setStatus(request.getStatus()); // PUBLISHED or HIDDEN
        faq.setAnsweredByManager(currentUser);

        return mapToResponse(faqRepository.save(faq));
    }

    @Override
    @PreAuthorize("hasRole('OWNER')")
    public void delete(Long id) {
        Faq faq = faqRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.FAQ_NOT_EXISTED));

        faq.setIsActive(false);
        faqRepository.save(faq);
    }

    private PageResponse<FaqResponse> createPageResponse(Page<Faq> page) {
        PageResponse<FaqResponse> response = new PageResponse<>();
        response.setPageNumber(page.getNumber() + 1);
        response.setPageSize(page.getSize());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setData(page.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList()));
        return response;
    }

    private FaqResponse mapToResponse(Faq faq) {
        return FaqResponse.builder()
                .faqId(faq.getFaqId())
                .name(faq.getName())
                .question(faq.getQuestion())
                .answer(faq.getAnswer())
                .category(faq.getCategory())
                .viewCount(faq.getViewCount())
                .status(faq.getStatus())
                .createdAt(faq.getCreatedAt())
                .updatedAt(faq.getUpdatedAt())
                .build();
    }
}

