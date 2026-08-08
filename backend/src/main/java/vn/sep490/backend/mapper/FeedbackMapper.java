package vn.sep490.backend.mapper;

import org.springframework.stereotype.Component;
import vn.sep490.backend.dto.response.FeedbackResponse;
import vn.sep490.backend.entity.Feedback;

@Component
public class FeedbackMapper {

    public FeedbackResponse toResponse(Feedback feedback) {
        if (feedback == null) return null;

        return new FeedbackResponse(
                feedback.getFeedbackId(),
                feedback.getBooking() != null ? feedback.getBooking().getBookingId() : null,
                feedback.getLearner() != null ? feedback.getLearner().getUserId() : 0,
                feedback.getLearner() != null ? feedback.getLearner().getFullName() : null,
                feedback.getInstructor() != null ? feedback.getInstructor().getUserId() : 0,
                feedback.getInstructor() != null ? feedback.getInstructor().getFullName() : null,
                feedback.getRating(),
                feedback.getComment(),
                feedback.getCreatedAt()
        );
    }
}
