package vn.sep490.backend.service;

import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.request.FaqAnswerRequest;
import vn.sep490.backend.dto.request.FaqRequest;
import vn.sep490.backend.dto.request.FaqReviewRequest;
import vn.sep490.backend.dto.response.FaqResponse;
import vn.sep490.backend.dto.response.PageResponse;

public interface FaqService {
    FaqResponse create(FaqRequest request);
    PageResponse<FaqResponse> getAllPublished(Pageable pageable);
    PageResponse<FaqResponse> getAll(Pageable pageable);
    FaqResponse getById(Long id);
    FaqResponse reviewFaq(Long id, FaqReviewRequest request);
    FaqResponse answerFaq(Long id, FaqAnswerRequest request);
    void delete(Long id);
}

