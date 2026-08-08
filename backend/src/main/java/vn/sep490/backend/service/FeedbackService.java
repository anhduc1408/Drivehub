package vn.sep490.backend.service;

import vn.sep490.backend.dto.request.FeedbackRequest;
import vn.sep490.backend.dto.response.FeedbackResponse;
import vn.sep490.backend.dto.response.LearnerBookingHistoryResponse;

import java.util.List;

public interface FeedbackService {
    FeedbackResponse submitFeedback(FeedbackRequest request, String username);
    List<FeedbackResponse> getMyFeedbacks(String username);
    FeedbackResponse getFeedbackByBookingId(Long bookingId, String username);
    List<FeedbackResponse> getAllFeedbacks(String username);
    List<LearnerBookingHistoryResponse> getLearnerBookingHistory(String username);
}
