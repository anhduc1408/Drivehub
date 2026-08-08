package vn.sep490.backend.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.sep490.backend.dto.request.FeedbackRequest;
import vn.sep490.backend.dto.response.FeedbackResponse;
import vn.sep490.backend.entity.Booking;
import vn.sep490.backend.entity.Feedback;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.enums.AttendanceStatus;
import vn.sep490.backend.enums.BookingStatus;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.FeedbackMapper;
import vn.sep490.backend.repository.BookingRepository;
import vn.sep490.backend.repository.FeedbackRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.service.impl.FeedbackServiceImpl;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class FeedbackServiceImplTest {

    @Mock
    private FeedbackRepository feedbackRepository;

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private FeedbackMapper feedbackMapper;

    @InjectMocks
    private FeedbackServiceImpl feedbackService;

    @Test
    void submitFeedback_Success() {
        FeedbackRequest request = new FeedbackRequest(1L, 5, "Dạy học rất tốt!");
        User learner = User.builder().userId(1).email("learner@gmail.com").fullName("Học viên").build();
        User instructor = User.builder().userId(2).email("instructor@gmail.com").fullName("Giảng viên").build();

        Booking booking = Booking.builder()
                .bookingId(1L)
                .learner(learner)
                .instructor(instructor)
                .status(BookingStatus.COMPLETED)
                .attendance(AttendanceStatus.PRESENT)
                .build();

        Feedback feedback = Feedback.builder()
                .feedbackId(10L)
                .booking(booking)
                .learner(learner)
                .instructor(instructor)
                .rating(5)
                .comment("Dạy học rất tốt!")
                .build();

        FeedbackResponse responseDto = new FeedbackResponse(
                10L, 1L, 1, "Học viên", 2, "Giảng viên", 5, "Dạy học rất tốt!", null
        );

        when(userRepository.findByEmail("learner@gmail.com")).thenReturn(Optional.of(learner));
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));
        when(feedbackRepository.existsByBooking_BookingId(1L)).thenReturn(false);
        when(feedbackRepository.save(any(Feedback.class))).thenReturn(feedback);
        when(feedbackMapper.toResponse(any(Feedback.class))).thenReturn(responseDto);

        FeedbackResponse result = feedbackService.submitFeedback(request, "learner@gmail.com");

        assertNotNull(result);
        assertEquals(10L, result.feedbackId());
        assertEquals("Học viên", result.learnerName());
        assertEquals("Giảng viên", result.instructorName());
        assertEquals(5, result.rating());
        verify(feedbackRepository, times(1)).save(any(Feedback.class));
    }

    @Test
    void submitFeedback_BookingNotOwned_ThrowsException() {
        FeedbackRequest request = new FeedbackRequest(1L, 5, "Dạy học rất tốt!");
        User otherLearner = User.builder().userId(2).email("other@gmail.com").build();
        User learner = User.builder().userId(1).email("learner@gmail.com").build();

        Booking booking = Booking.builder()
                .bookingId(1L)
                .learner(learner)
                .build();

        when(userRepository.findByEmail("other@gmail.com")).thenReturn(Optional.of(otherLearner));
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));

        AppException exception = assertThrows(AppException.class, () ->
                feedbackService.submitFeedback(request, "other@gmail.com")
        );
        assertEquals(ErrorCode.LESSON_NOT_OWNED, exception.getErrorCode());
    }

    @Test
    void submitFeedback_BookingNotCompleted_ThrowsException() {
        FeedbackRequest request = new FeedbackRequest(1L, 5, "Dạy học rất tốt!");
        User learner = User.builder().userId(1).email("learner@gmail.com").build();

        Booking booking = Booking.builder()
                .bookingId(1L)
                .learner(learner)
                .status(BookingStatus.BOOKED) // not completed
                .attendance(AttendanceStatus.PRESENT)
                .build();

        when(userRepository.findByEmail("learner@gmail.com")).thenReturn(Optional.of(learner));
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));

        AppException exception = assertThrows(AppException.class, () ->
                feedbackService.submitFeedback(request, "learner@gmail.com")
        );
        assertEquals(ErrorCode.BOOKING_NOT_COMPLETED, exception.getErrorCode());
    }

    @Test
    void getLearnerBookingHistory_Success() {
        User learner = User.builder().userId(1).email("learner@gmail.com").fullName("Học viên").build();
        User instructor = User.builder().userId(2).email("instructor@gmail.com").fullName("Giảng viên").build();

        Booking booking = Booking.builder()
                .bookingId(1L)
                .learner(learner)
                .instructor(instructor)
                .status(BookingStatus.COMPLETED)
                .attendance(AttendanceStatus.PRESENT)
                .bookingDate(java.time.LocalDate.now())
                .timeSlot(1)
                .build();

        Feedback feedback = Feedback.builder()
                .feedbackId(10L)
                .booking(booking)
                .learner(learner)
                .instructor(instructor)
                .rating(5)
                .comment("Tuyệt vời")
                .build();

        when(userRepository.findByEmail("learner@gmail.com")).thenReturn(Optional.of(learner));
        when(feedbackRepository.findByLearner_UserIdOrderByCreatedAtDesc(1)).thenReturn(java.util.List.of(feedback));
        when(bookingRepository.findByLearner_UserIdOrderByBookingDateDescTimeSlotDesc(1)).thenReturn(java.util.List.of(booking));

        java.util.List<vn.sep490.backend.dto.response.LearnerBookingHistoryResponse> result =
                feedbackService.getLearnerBookingHistory("learner@gmail.com");

        assertNotNull(result);
        assertEquals(1, result.size());
        assertTrue(result.get(0).hasFeedback());
        assertEquals(10L, result.get(0).feedbackId());
        assertEquals("Giảng viên", result.get(0).instructorName());
    }
}
