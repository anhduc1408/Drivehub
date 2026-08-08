package vn.sep490.backend.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.FeedbackRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.FeedbackResponse;
import vn.sep490.backend.dto.response.LearnerBookingHistoryResponse;
import vn.sep490.backend.service.FeedbackService;

import java.util.List;

@RestController
@RequestMapping("/api/v1/feedbacks")
@RequiredArgsConstructor
public class FeedbackController {

    private final FeedbackService feedbackService;

    @PostMapping
    @PreAuthorize("hasRole('LEARNER')")
    public ApiResponse<FeedbackResponse> submitFeedback(
            @RequestBody @Valid FeedbackRequest request
    ) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();

        FeedbackResponse result = feedbackService.submitFeedback(request, username);

        return ApiResponse.<FeedbackResponse>builder()
                .result(result)
                .message("Đánh giá ca học thành công")
                .build();
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('LEARNER')")
    public ApiResponse<List<FeedbackResponse>> getMyFeedbacks() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();

        List<FeedbackResponse> result = feedbackService.getMyFeedbacks(username);

        return ApiResponse.<List<FeedbackResponse>>builder()
                .result(result)
                .message("Lấy danh sách đánh giá của bạn thành công")
                .build();
    }

    @GetMapping("/my-bookings")
    @PreAuthorize("hasRole('LEARNER')")
    public ApiResponse<List<LearnerBookingHistoryResponse>> getLearnerBookingHistory() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();

        List<LearnerBookingHistoryResponse> result = feedbackService.getLearnerBookingHistory(username);

        return ApiResponse.<List<LearnerBookingHistoryResponse>>builder()
                .result(result)
                .message("Lấy danh sách lịch sử học tập thành công")
                .build();
    }

    @GetMapping("/booking/{bookingId}")
    @PreAuthorize("hasAnyRole('LEARNER', 'OWNER', 'MANAGER')")
    public ApiResponse<FeedbackResponse> getFeedbackByBookingId(
            @PathVariable Long bookingId
    ) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();

        FeedbackResponse result = feedbackService.getFeedbackByBookingId(bookingId, username);

        return ApiResponse.<FeedbackResponse>builder()
                .result(result)
                .message("Lấy chi tiết đánh giá thành công")
                .build();
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER')")
    public ApiResponse<List<FeedbackResponse>> getAllFeedbacks() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();

        List<FeedbackResponse> result = feedbackService.getAllFeedbacks(username);

        return ApiResponse.<List<FeedbackResponse>>builder()
                .result(result)
                .message("Lấy tất cả danh sách đánh giá thành công")
                .build();
    }
}
