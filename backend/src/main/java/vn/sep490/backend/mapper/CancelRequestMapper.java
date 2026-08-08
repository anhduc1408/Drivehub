package vn.sep490.backend.mapper;

import org.springframework.stereotype.Component;
import vn.sep490.backend.dto.response.CancelBookingResponse;
import vn.sep490.backend.entity.CancelRequest;

@Component
public class CancelRequestMapper {

    public CancelBookingResponse toCancelBookingResponse(CancelRequest cancelRequest, String message) {
        if (cancelRequest == null) return null;
        
        return new CancelBookingResponse(
            cancelRequest.getCancelRequestId(),
            cancelRequest.getBooking() != null ? cancelRequest.getBooking().getBookingId() : null,
            cancelRequest.getStatus() != null ? cancelRequest.getStatus().name() : null,
            message
        );
    }

    public vn.sep490.backend.dto.response.CancelRequestResponse toCancelRequestResponse(CancelRequest cancelRequest) {
        if (cancelRequest == null) return null;

        vn.sep490.backend.entity.Booking booking = cancelRequest.getBooking();
        if (booking == null) return null;

        vn.sep490.backend.entity.User learner = booking.getLearner();
        vn.sep490.backend.entity.Enrollment enrollment = booking.getEnrollment();

        String courseName = null;
        if (enrollment != null && enrollment.getCourse() != null) {
            courseName = enrollment.getCourse().getName();
        }

        return vn.sep490.backend.dto.response.CancelRequestResponse.builder()
            .cancelRequestId(cancelRequest.getCancelRequestId())
            .bookingId(booking.getBookingId())
            .learnerId(learner != null ? learner.getUserId() : null)
            .learnerName(learner != null ? learner.getFullName() : null)
            .learnerAvatar(learner != null ? learner.getAvatarUrl() : null)
            .courseName(courseName)
            .bookingDate(booking.getBookingDate())
            .timeSlot(booking.getTimeSlot())
            .status(cancelRequest.getStatus() != null ? cancelRequest.getStatus().name() : null)
            .reason(cancelRequest.getReason())
            .build();
    }
}
