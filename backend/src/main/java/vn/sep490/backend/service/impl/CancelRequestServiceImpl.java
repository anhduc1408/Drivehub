package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.response.CancelRequestResponse;
import vn.sep490.backend.entity.Booking;
import vn.sep490.backend.entity.CancelRequest;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.enums.BookingStatus;
import vn.sep490.backend.enums.CancelRequestStatus;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.CancelRequestMapper;
import vn.sep490.backend.repository.BookingRepository;
import vn.sep490.backend.repository.CancelRequestRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.service.CancelRequestService;
import vn.sep490.backend.service.EmailService;

@Service
@RequiredArgsConstructor
@Slf4j
public class CancelRequestServiceImpl implements CancelRequestService {

    private final CancelRequestRepository cancelRequestRepository;
    private final BookingRepository bookingRepository;
    private final vn.sep490.backend.repository.LearnerProfileRepository learnerProfileRepository;
    private final UserRepository userRepository;
    private final CancelRequestMapper cancelRequestMapper;
    private final EmailService emailService;

    private User getLoggedInUser() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
        return userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<CancelRequestResponse> getPendingRequests(int page, int size) {
        User loggedInUser = getLoggedInUser();
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());

        Page<CancelRequest> requests = cancelRequestRepository.findByStatusAndBookingInstructorUserId(
            CancelRequestStatus.PENDING, loggedInUser.getUserId(), pageable);

        return requests.map(cancelRequestMapper::toCancelRequestResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<CancelRequestResponse> getAllRequests(int page, int size) {
        User loggedInUser = getLoggedInUser();
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());

        Page<CancelRequest> requests = cancelRequestRepository.findByBookingInstructorUserId(
            loggedInUser.getUserId(), pageable);

        return requests.map(cancelRequestMapper::toCancelRequestResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public long getPendingCount() {
        User loggedInUser = getLoggedInUser();
        return cancelRequestRepository.countByStatusAndBookingInstructorUserId(
            CancelRequestStatus.PENDING, loggedInUser.getUserId());
    }

    @Override
    @Transactional
    public CancelRequestResponse approveCancelRequest(Long cancelRequestId) {
        User loggedInUser = getLoggedInUser();

        CancelRequest cancelRequest = cancelRequestRepository.findById(cancelRequestId)
                .orElseThrow(() -> new AppException(ErrorCode.CANCEL_REQUEST_NOT_FOUND));

        if (cancelRequest.getStatus() != CancelRequestStatus.PENDING) {
            throw new AppException(ErrorCode.CANCEL_REQUEST_NOT_PENDING);
        }

        Booking booking = cancelRequest.getBooking();
        if (booking.getInstructor().getUserId() != loggedInUser.getUserId()) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }

        // BR-3, BR-5: Update status
        cancelRequest.setStatus(CancelRequestStatus.APPROVED);
        cancelRequestRepository.save(cancelRequest);

        booking.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(booking);

        // Hoàn lại quỹ giờ cho học viên
        User learner = booking.getLearner();
        if (learner != null) {
            learnerProfileRepository.findByUser_UserId(learner.getUserId())
                .ifPresent(learnerProfile -> {
                    if (learnerProfile.getVersion() == null) learnerProfile.setVersion(0);
                    learnerProfile.setUsedSlots(Math.max(0, learnerProfile.getUsedSlots() - 1));
                    learnerProfileRepository.save(learnerProfile);
                });
        }

        // Send email
        if (learner != null && learner.getEmail() != null) {
            emailService.sendCancelRequestResultEmail(learner.getEmail(), "Đã chấp nhận hủy", null);
        }

        return cancelRequestMapper.toCancelRequestResponse(cancelRequest);
    }

    @Override
    @Transactional
    public CancelRequestResponse rejectCancelRequest(Long cancelRequestId, String reason) {
        if (reason == null || reason.trim().isEmpty()) {
            throw new AppException(ErrorCode.REJECT_REASON_REQUIRED);
        }

        User loggedInUser = getLoggedInUser();

        CancelRequest cancelRequest = cancelRequestRepository.findById(cancelRequestId)
                .orElseThrow(() -> new AppException(ErrorCode.CANCEL_REQUEST_NOT_FOUND));

        if (cancelRequest.getStatus() != CancelRequestStatus.PENDING) {
            throw new AppException(ErrorCode.CANCEL_REQUEST_NOT_PENDING);
        }

        Booking booking = cancelRequest.getBooking();
        if (booking.getInstructor().getUserId() != loggedInUser.getUserId()) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }

        cancelRequest.setStatus(CancelRequestStatus.REJECTED);
        cancelRequest.setSystemNote(reason); 
        cancelRequestRepository.save(cancelRequest);

        // Reset Booking status
        booking.setStatus(BookingStatus.BOOKED);
        bookingRepository.save(booking);

        // Send email
        User learner = booking.getLearner();
        if (learner != null && learner.getEmail() != null) {
            emailService.sendCancelRequestResultEmail(learner.getEmail(), "Đã từ chối hủy", reason);
        }

        return cancelRequestMapper.toCancelRequestResponse(cancelRequest);
    }
}
