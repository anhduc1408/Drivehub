package vn.sep490.backend.mapper;

import org.springframework.stereotype.Component;
import vn.sep490.backend.dto.request.BookingRequest;
import vn.sep490.backend.dto.response.BookingResponse;
import vn.sep490.backend.entity.Booking;

@Component
public class BookingMapper {
    public BookingResponse toBookingResponse(Booking booking) {
        if (booking == null) return null;
        
        return new BookingResponse(
            booking.getBookingId(),
            booking.getLearner() != null ? booking.getLearner().getUserId() : null,
            booking.getInstructor() != null ? booking.getInstructor().getUserId() : null,
            booking.getInstructor() != null ? booking.getInstructor().getFullName() : null,
            booking.getBookingDate(),
            booking.getTimeSlot(),
            booking.getStatus()
        );
    }
}
