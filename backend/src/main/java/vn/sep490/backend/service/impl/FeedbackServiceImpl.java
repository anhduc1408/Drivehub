package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.FeedbackRequest;
import vn.sep490.backend.dto.response.FeedbackResponse;
import vn.sep490.backend.dto.response.LearnerBookingHistoryResponse;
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
import vn.sep490.backend.service.FeedbackService;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class FeedbackServiceImpl implements FeedbackService {

    private final FeedbackRepository feedbackRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final FeedbackMapper feedbackMapper;

    @Override
    public FeedbackResponse submitFeedback(FeedbackRequest request, String username) {
        log.info("Học viên {} thực hiện đánh giá cho ca học ID: {}", username, request.bookingId());

        User currentUser = userRepository.findByEmail(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        Booking booking = bookingRepository.findById(request.bookingId())
                .orElseThrow(() -> new AppException(ErrorCode.LESSON_NOT_FOUND));

        // 1. Kiểm tra quyền sở hữu ca học (chỉ chính học viên của ca học đó mới được đánh giá)
        if (booking.getLearner().getUserId() != currentUser.getUserId()) {
            throw new AppException(ErrorCode.LESSON_NOT_OWNED);
        }

        // 2. Kiểm tra ca học đã hoàn thành và điểm danh "PRESENT" chưa
        if (booking.getStatus() != BookingStatus.COMPLETED || booking.getAttendance() != AttendanceStatus.PRESENT) {
            throw new AppException(ErrorCode.BOOKING_NOT_COMPLETED);
        }

        // 3. Kiểm tra đã có đánh giá cho ca học này chưa
        if (feedbackRepository.existsByBooking_BookingId(request.bookingId())) {
            throw new AppException(ErrorCode.FEEDBACK_ALREADY_EXISTS);
        }

        // 4. Tạo đánh giá mới
        Feedback feedback = Feedback.builder()
                .booking(booking)
                .learner(currentUser)
                .instructor(booking.getInstructor())
                .rating(request.rating())
                .comment(request.comment())
                .build();
        feedback.setIsActive(true);

        feedback = feedbackRepository.save(feedback);
        log.info("Lưu đánh giá thành công cho ca học ID: {}", request.bookingId());

        return feedbackMapper.toResponse(feedback);
    }

    @Override
    @Transactional(readOnly = true)
    public List<FeedbackResponse> getMyFeedbacks(String username) {
        log.info("Lấy danh sách đánh giá của học viên: {}", username);

        User currentUser = userRepository.findByEmail(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        List<Feedback> feedbacks = feedbackRepository.findByLearner_UserIdOrderByCreatedAtDesc(currentUser.getUserId());

        return feedbacks.stream()
                .map(feedbackMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public FeedbackResponse getFeedbackByBookingId(Long bookingId, String username) {
        log.info("Lấy đánh giá cho ca học ID: {} bởi {}", bookingId, username);

        User currentUser = userRepository.findByEmail(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        Feedback feedback = feedbackRepository.findByBooking_BookingId(bookingId)
                .orElseThrow(() -> new AppException(ErrorCode.FEEDBACK_NOT_FOUND));

        boolean isAdmin = currentUser.getRoles().stream()
                .anyMatch(role -> role.getName().equals("OWNER") || role.getName().equals("MANAGER"));

        // Chỉ Admin (Owner, Manager) hoặc chính học viên thực hiện đánh giá mới được xem
        if (!isAdmin && feedback.getLearner().getUserId() != currentUser.getUserId()) {
            throw new AppException(ErrorCode.LESSON_NOT_OWNED);
        }

        return feedbackMapper.toResponse(feedback);
    }

    @Override
    @Transactional(readOnly = true)
    public List<FeedbackResponse> getAllFeedbacks(String username) {
        log.info("Lấy tất cả danh sách đánh giá (chỉ dành cho Admin): {}", username);

        User currentUser = userRepository.findByEmail(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        boolean isAdmin = currentUser.getRoles().stream()
                .anyMatch(role -> role.getName().equals("OWNER") || role.getName().equals("MANAGER"));

        if (!isAdmin) {
            throw new AppException(ErrorCode.LESSON_NOT_OWNED);
        }

        List<Feedback> feedbacks = feedbackRepository.findAll();

        return feedbacks.stream()
                .map(feedbackMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<LearnerBookingHistoryResponse> getLearnerBookingHistory(String username) {
        log.info("Lấy lịch sử học tập kèm đánh giá của học viên: {}", username);

        User currentUser = userRepository.findByEmail(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        // Lấy tất cả feedbacks của học viên
        List<Feedback> learnerFeedbacks = feedbackRepository.findByLearner_UserIdOrderByCreatedAtDesc(currentUser.getUserId());
        
        // Map bookingId -> feedbackId
        Map<Long, Long> bookingToFeedbackIdMap = learnerFeedbacks.stream()
                .filter(f -> f.getBooking() != null)
                .collect(Collectors.toMap(
                        f -> f.getBooking().getBookingId(),
                        Feedback::getFeedbackId,
                        (existing, replacement) -> existing // phòng ngừa dữ liệu trùng lặp
                ));

        // Lấy tất cả bookings của học viên
        List<Booking> bookings = bookingRepository.findByLearner_UserIdOrderByBookingDateDescTimeSlotDesc(currentUser.getUserId());

        return bookings.stream()
                .map(booking -> new LearnerBookingHistoryResponse(
                        booking.getBookingId(),
                        booking.getBookingDate(),
                        booking.getTimeSlot(),
                        booking.getStatus(),
                        booking.getAttendance(),
                        booking.getInstructor() != null ? booking.getInstructor().getFullName() : null,
                        bookingToFeedbackIdMap.containsKey(booking.getBookingId()),
                        bookingToFeedbackIdMap.get(booking.getBookingId())
                ))
                .collect(Collectors.toList());
    }
}
