package vn.sep490.backend.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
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
import vn.sep490.backend.service.impl.CancelRequestServiceImpl;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CancelRequestServiceImplTest {

    @Mock
    private CancelRequestRepository cancelRequestRepository;
    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private CancelRequestMapper cancelRequestMapper;
    @Mock
    private EmailService emailService;
    @Mock
    private vn.sep490.backend.repository.LearnerProfileRepository learnerProfileRepository;

    @Mock
    private SecurityContext securityContext;
    @Mock
    private Authentication authentication;

    @InjectMocks
    private CancelRequestServiceImpl cancelRequestService;

    private User instructor;
    private User learner;
    private Booking booking;
    private CancelRequest cancelRequest;

    @BeforeEach
    void setUp() {
        instructor = new User();
        instructor.setUserId(1);
        instructor.setEmail("instructor@test.com");

        learner = new User();
        learner.setUserId(2);
        learner.setEmail("learner@test.com");

        booking = new Booking();
        booking.setBookingId(10L);
        booking.setInstructor(instructor);
        booking.setLearner(learner);
        booking.setStatus(BookingStatus.BOOKED);

        cancelRequest = new CancelRequest();
        cancelRequest.setCancelRequestId(100L);
        cancelRequest.setBooking(booking);
        cancelRequest.setStatus(CancelRequestStatus.PENDING);
    }

    private void mockSecurityContext() {
        SecurityContextHolder.setContext(securityContext);
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("instructor@test.com");
        when(userRepository.findByEmail("instructor@test.com")).thenReturn(Optional.of(instructor));
    }

    @Test
    void getPendingRequests_Success() {
        mockSecurityContext();
        Page<CancelRequest> pageData = new PageImpl<>(List.of(cancelRequest));
        when(cancelRequestRepository.findByStatusAndBookingInstructorUserId(
                eq(CancelRequestStatus.PENDING), eq(instructor.getUserId()), any(Pageable.class)))
                .thenReturn(pageData);
        when(cancelRequestMapper.toCancelRequestResponse(any(CancelRequest.class)))
                .thenReturn(CancelRequestResponse.builder().cancelRequestId(100L).build());

        Page<CancelRequestResponse> result = cancelRequestService.getPendingRequests(0, 10);

        assertEquals(1, result.getTotalElements());
        assertEquals(100L, result.getContent().get(0).cancelRequestId());
    }

    @Test
    void approveCancelRequest_Success() {
        mockSecurityContext();
        when(cancelRequestRepository.findById(100L)).thenReturn(Optional.of(cancelRequest));
        when(learnerProfileRepository.findByUser_UserId(learner.getUserId())).thenReturn(Optional.empty());
        when(cancelRequestMapper.toCancelRequestResponse(any(CancelRequest.class)))
                .thenReturn(CancelRequestResponse.builder().status("APPROVED").build());

        CancelRequestResponse response = cancelRequestService.approveCancelRequest(100L);

        assertEquals(CancelRequestStatus.APPROVED, cancelRequest.getStatus());
        assertEquals(BookingStatus.CANCELLED, booking.getStatus());
        verify(cancelRequestRepository, times(1)).save(cancelRequest);
        verify(bookingRepository, times(1)).save(booking);
        verify(emailService, times(1)).sendCancelRequestResultEmail(eq(learner.getEmail()), anyString(), isNull());
        assertEquals("APPROVED", response.status());
    }

    @Test
    void approveCancelRequest_NotPending_ThrowsException() {
        mockSecurityContext();
        cancelRequest.setStatus(CancelRequestStatus.APPROVED);
        when(cancelRequestRepository.findById(100L)).thenReturn(Optional.of(cancelRequest));

        AppException exception = assertThrows(AppException.class, () -> cancelRequestService.approveCancelRequest(100L));
        assertEquals(ErrorCode.CANCEL_REQUEST_NOT_PENDING, exception.getErrorCode());
    }

    @Test
    void approveCancelRequest_Unauthorized_ThrowsException() {
        mockSecurityContext();
        User anotherInstructor = new User();
        anotherInstructor.setUserId(99);
        booking.setInstructor(anotherInstructor);
        when(cancelRequestRepository.findById(100L)).thenReturn(Optional.of(cancelRequest));

        AppException exception = assertThrows(AppException.class, () -> cancelRequestService.approveCancelRequest(100L));
        assertEquals(ErrorCode.UNAUTHORIZED, exception.getErrorCode());
    }

    @Test
    void rejectCancelRequest_Success() {
        mockSecurityContext();
        when(cancelRequestRepository.findById(100L)).thenReturn(Optional.of(cancelRequest));
        when(cancelRequestMapper.toCancelRequestResponse(any(CancelRequest.class)))
                .thenReturn(CancelRequestResponse.builder().status("REJECTED").build());

        CancelRequestResponse response = cancelRequestService.rejectCancelRequest(100L, "Reason test");

        assertEquals(CancelRequestStatus.REJECTED, cancelRequest.getStatus());
        assertEquals("Reason test", cancelRequest.getSystemNote());
        assertEquals(BookingStatus.BOOKED, booking.getStatus());
        verify(cancelRequestRepository, times(1)).save(cancelRequest);
        verify(bookingRepository, times(1)).save(booking);
        verify(emailService, times(1)).sendCancelRequestResultEmail(eq(learner.getEmail()), anyString(), eq("Reason test"));
        assertEquals("REJECTED", response.status());
    }

    @Test
    void rejectCancelRequest_NoReason_ThrowsException() {
        AppException exception = assertThrows(AppException.class, () -> cancelRequestService.rejectCancelRequest(100L, "   "));
        assertEquals(ErrorCode.REJECT_REASON_REQUIRED, exception.getErrorCode());
    }
}
