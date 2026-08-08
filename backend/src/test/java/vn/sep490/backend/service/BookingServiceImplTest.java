package vn.sep490.backend.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.sep490.backend.dto.request.BookingRequest;
import vn.sep490.backend.dto.response.BookingResponse;
import vn.sep490.backend.entity.Booking;
import vn.sep490.backend.entity.LearnerProfile;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.BookingMapper;
import vn.sep490.backend.repository.BookingRepository;
import vn.sep490.backend.repository.LearnerProfileRepository;
import vn.sep490.backend.repository.UserRepository;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class BookingServiceImplTest {

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private LearnerProfileRepository learnerProfileRepository;

    @Mock
    private BookingMapper bookingMapper;

    @Mock
    private vn.sep490.backend.repository.SystemHolidayRepository systemHolidayRepository;

    @Mock
    private vn.sep490.backend.repository.BusyScheduleRepository busyScheduleRepository;

    @Mock
    private vn.sep490.backend.repository.CancelRequestRepository cancelRequestRepository;

    @Mock
    private vn.sep490.backend.mapper.CancelRequestMapper cancelRequestMapper;

    @Mock
    private vn.sep490.backend.service.EmailService emailService;

    @Mock
    private vn.sep490.backend.repository.NotificationCampaignRepository campaignRepository;

    @Mock
    private vn.sep490.backend.repository.UserNotificationRepository userNotificationRepository;

    @Mock
    private vn.sep490.backend.repository.InstructorProfileRepository instructorProfileRepository;

    @Mock
    private vn.sep490.backend.service.SystemSettingService systemSettingService;

    @Mock
    private vn.sep490.backend.websocket.SlotUpdateWebSocketHandler slotUpdateWebSocketHandler;

    @InjectMocks
    private BookingServiceImpl bookingService;

    @BeforeEach
    void setUp() {
        lenient().when(systemSettingService.getSettingValue("BOOKING_OPEN_DAY", "SATURDAY")).thenReturn("MONDAY");
        lenient().when(systemSettingService.getSettingValue("BOOKING_OPEN_TIME", "18:30")).thenReturn("00:00");
    }

    @Test
    void bookPracticalLesson_Success() {
        BookingRequest request = new BookingRequest(2, LocalDate.now().plusDays(7), 1);
        User learner = User.builder().userId(1).email("learner").build();
        User instructor = User.builder().userId(2).email("instructor").build();
        LearnerProfile learnerProfile = LearnerProfile.builder().user(learner).practiceQuota(10).usedSlots(0).build();
        
        Booking booking = Booking.builder().learner(learner).instructor(instructor).build();
        BookingResponse response = new BookingResponse(1L, 1, 2, "Inst", request.bookingDate(), request.timeSlot(), vn.sep490.backend.enums.BookingStatus.BOOKED);

        when(userRepository.findByEmail("learner")).thenReturn(Optional.of(learner));
        when(userRepository.findById(2)).thenReturn(Optional.of(instructor));
        when(learnerProfileRepository.findByUser_UserId(1)).thenReturn(Optional.of(learnerProfile));
        when(instructorProfileRepository.findByUser_UserId(2)).thenReturn(Optional.empty());
        when(bookingRepository.existsByLearner_UserIdAndBookingDateAndTimeSlot(any(), any(), anyInt())).thenReturn(false);
        when(bookingRepository.existsByInstructor_UserIdAndBookingDateAndTimeSlot(any(), any(), anyInt())).thenReturn(false);
        when(bookingRepository.save(any(Booking.class))).thenReturn(booking);
        when(bookingMapper.toBookingResponse(any(Booking.class))).thenReturn(response);

        BookingResponse result = bookingService.bookPracticalLesson(request, "learner", "key123");

        assertNotNull(result);
        assertEquals(2, result.instructorId());
        verify(bookingRepository, times(1)).save(any(Booking.class));
        assertEquals(1, learnerProfile.getUsedSlots());
        verify(learnerProfileRepository, times(1)).save(learnerProfile);
    }

    @Test
    void bookPracticalLesson_UserNotFound_ThrowsException() {
        BookingRequest request = new BookingRequest(2, LocalDate.now().plusDays(7), 1);
        when(userRepository.findByEmail("learner")).thenReturn(Optional.empty());

        AppException exception = assertThrows(AppException.class, () -> 
            bookingService.bookPracticalLesson(request, "learner", "key123")
        );
        assertEquals(ErrorCode.USER_NOT_EXISTED, exception.getErrorCode());
    }
    
    @Test
    void bookPracticalLesson_InsufficientHours_ThrowsException() {
        BookingRequest request = new BookingRequest(2, LocalDate.now().plusDays(7), 1);
        User learner = User.builder().userId(1).email("learner").build();
        User instructor = User.builder().userId(2).email("instructor").build();
        LearnerProfile learnerProfile = LearnerProfile.builder().user(learner).practiceQuota(10).usedSlots(10).build();
        
        when(userRepository.findByEmail("learner")).thenReturn(Optional.of(learner));
        when(userRepository.findById(2)).thenReturn(Optional.of(instructor));
        when(learnerProfileRepository.findByUser_UserId(1)).thenReturn(Optional.of(learnerProfile));
        when(instructorProfileRepository.findByUser_UserId(2)).thenReturn(Optional.empty());

        AppException exception = assertThrows(AppException.class, () -> 
            bookingService.bookPracticalLesson(request, "learner", "key123")
        );
        assertEquals(ErrorCode.INSUFFICIENT_HOURS, exception.getErrorCode());
    }

    @Test
    void cancelBooking_EarlyCancellation_Success() {
        vn.sep490.backend.dto.request.CancelBookingRequest request = new vn.sep490.backend.dto.request.CancelBookingRequest("Bị ốm đột xuất");
        User learner = User.builder().userId(1).email("learner").build();
        User instructor = User.builder().userId(2).email("instructor").build();
        LearnerProfile learnerProfile = LearnerProfile.builder().user(learner).practiceQuota(10).usedSlots(5).build();
        Booking booking = Booking.builder()
                .bookingId(1L)
                .learner(learner)
                .instructor(instructor)
                .bookingDate(LocalDate.now().plusDays(2))
                .timeSlot(1)
                .status(vn.sep490.backend.enums.BookingStatus.BOOKED)
                .build();

        vn.sep490.backend.entity.CancelRequest cancelReq = new vn.sep490.backend.entity.CancelRequest();
        vn.sep490.backend.dto.response.CancelBookingResponse response = new vn.sep490.backend.dto.response.CancelBookingResponse(1L, 1L, "APPROVED", "Hủy lịch thành công");

        when(userRepository.findByEmail("learner")).thenReturn(Optional.of(learner));
        when(bookingRepository.findByIdWithPessimisticLock(1L)).thenReturn(Optional.of(booking));
        when(learnerProfileRepository.findByUser_UserId(1)).thenReturn(Optional.of(learnerProfile));
        when(cancelRequestMapper.toCancelBookingResponse(any(), anyString())).thenReturn(response);

        vn.sep490.backend.dto.response.CancelBookingResponse result = bookingService.cancelBooking(1L, request, "learner");

        assertEquals("APPROVED", result.status());
        verify(bookingRepository, times(1)).save(booking);
        verify(cancelRequestRepository, times(1)).save(any());
        assertEquals(vn.sep490.backend.enums.BookingStatus.CANCELLED, booking.getStatus());
        assertEquals(4, learnerProfile.getUsedSlots());
    }

    @Test
    void cancelBooking_LateCancellationMissingReason_Success() {
        vn.sep490.backend.dto.request.CancelBookingRequest request = new vn.sep490.backend.dto.request.CancelBookingRequest("");
        User learner = User.builder().userId(1).email("learner").build();
        User instructor = User.builder().userId(2).email("instructor").build();
        Booking booking = Booking.builder()
                .bookingId(1L)
                .learner(learner)
                .instructor(instructor)
                .bookingDate(LocalDate.now().minusDays(1))
                .timeSlot(1)
                .status(vn.sep490.backend.enums.BookingStatus.BOOKED)
                .build();

        vn.sep490.backend.dto.response.CancelBookingResponse response = new vn.sep490.backend.dto.response.CancelBookingResponse(1L, 1L, "PENDING_CANCEL", "Đơn xin hủy đã được gửi và đang chờ duyệt");

        when(userRepository.findByEmail("learner")).thenReturn(Optional.of(learner));
        when(bookingRepository.findByIdWithPessimisticLock(1L)).thenReturn(Optional.of(booking));
        when(cancelRequestMapper.toCancelBookingResponse(any(), anyString())).thenReturn(response);

        vn.sep490.backend.dto.response.CancelBookingResponse result = bookingService.cancelBooking(1L, request, "learner");

        assertEquals("PENDING_CANCEL", result.status());
        assertEquals(vn.sep490.backend.enums.BookingStatus.PENDING_CANCEL, booking.getStatus());
        verify(bookingRepository, times(1)).save(booking);
        verify(cancelRequestRepository, times(1)).save(any());
    }

    @Test
    void bookPracticalLesson_SlotIsBusy_ThrowsException() {
        BookingRequest request = new BookingRequest(2, LocalDate.now().plusDays(7), 1);
        User learner = User.builder().userId(1).email("learner").build();
        User instructor = User.builder().userId(2).email("instructor").build();
        LearnerProfile learnerProfile = LearnerProfile.builder().user(learner).practiceQuota(10).usedSlots(0).build();

        when(userRepository.findByEmail("learner")).thenReturn(Optional.of(learner));
        when(userRepository.findById(2)).thenReturn(Optional.of(instructor));
        when(learnerProfileRepository.findByUser_UserId(1)).thenReturn(Optional.of(learnerProfile));
        when(instructorProfileRepository.findByUser_UserId(2)).thenReturn(Optional.empty());
        when(bookingRepository.existsByLearner_UserIdAndBookingDateAndTimeSlot(any(), any(), anyInt())).thenReturn(false);
        when(bookingRepository.existsByInstructor_UserIdAndBookingDateAndTimeSlot(any(), any(), anyInt())).thenReturn(false);
        when(busyScheduleRepository.existsByInstructor_UserIdAndScheduleDateAndTimeSlot(any(), any(), anyInt())).thenReturn(true);

        AppException exception = assertThrows(AppException.class, () ->
            bookingService.bookPracticalLesson(request, "learner", "key123")
        );
        assertEquals(ErrorCode.SLOT_ALREADY_BOOKED, exception.getErrorCode());
    }

    @Test
    void toggleInstructorBusy_Success_FutureDate() {
        LocalDate futureDate = LocalDate.now().plusDays(14);
        User instructor = User.builder().userId(2).email("instructor").build();

        when(userRepository.findByEmailWithPessimisticLock("instructor")).thenReturn(Optional.of(instructor));
        when(instructorProfileRepository.findByUser_UserId(2)).thenReturn(Optional.empty());
        when(bookingRepository.findByInstructor_UserIdAndBookingDateBetween(any(), any(), any())).thenReturn(java.util.Collections.emptyList());
        when(systemHolidayRepository.findOverlappingHolidays(any(), any())).thenReturn(java.util.Collections.emptyList());
        when(busyScheduleRepository.findByInstructor_UserIdAndScheduleDateAndTimeSlot(any(), any(), anyInt())).thenReturn(Optional.empty());

        assertDoesNotThrow(() ->
            bookingService.toggleInstructorBusy(futureDate, 1, "instructor")
        );
        verify(busyScheduleRepository, times(1)).save(any());
    }

    @Test
    void confirmAttendance_Success() {
        User instructor = User.builder().userId(2).email("instructor").fullName("Trần Long").build();
        User learner = User.builder().userId(1).email("learner").fullName("Nguyễn Học").build();
        Booking booking = Booking.builder()
                .bookingId(10L)
                .instructor(instructor)
                .learner(learner)
                .bookingDate(LocalDate.now().minusDays(1))
                .timeSlot(1)
                .status(vn.sep490.backend.enums.BookingStatus.BOOKED)
                .attendance(vn.sep490.backend.enums.AttendanceStatus.PENDING)
                .build();

        when(userRepository.findByEmail("instructor")).thenReturn(Optional.of(instructor));
        when(bookingRepository.findById(10L)).thenReturn(Optional.of(booking));
        when(instructorProfileRepository.findByUser_UserId(2)).thenReturn(Optional.empty());
        when(cancelRequestRepository.findByBookingBookingIdAndStatus(10L, vn.sep490.backend.enums.CancelRequestStatus.PENDING)).thenReturn(Optional.empty());

        bookingService.confirmAttendance(10L, "PRESENT", "instructor");

        assertEquals(vn.sep490.backend.enums.BookingStatus.COMPLETED, booking.getStatus());
        assertEquals(vn.sep490.backend.enums.AttendanceStatus.PRESENT, booking.getAttendance());
        verify(bookingRepository, times(1)).save(booking);
    }

    @Test
    void confirmAttendance_ReAttend_Success() {
        User instructor = User.builder().userId(2).email("instructor").fullName("Trần Long").build();
        User learner = User.builder().userId(1).email("learner").fullName("Nguyễn Học").build();
        Booking booking = Booking.builder()
                .bookingId(10L)
                .instructor(instructor)
                .learner(learner)
                .bookingDate(LocalDate.now().minusDays(1))
                .timeSlot(1)
                .status(vn.sep490.backend.enums.BookingStatus.COMPLETED)
                .attendance(vn.sep490.backend.enums.AttendanceStatus.PRESENT)
                .build();
 
        when(userRepository.findByEmail("instructor")).thenReturn(Optional.of(instructor));
        when(bookingRepository.findById(10L)).thenReturn(Optional.of(booking));
        when(instructorProfileRepository.findByUser_UserId(2)).thenReturn(Optional.empty());
        when(cancelRequestRepository.findByBookingBookingIdAndStatus(10L, vn.sep490.backend.enums.CancelRequestStatus.PENDING)).thenReturn(Optional.empty());
 
        bookingService.confirmAttendance(10L, "ABSENT", "instructor");
 
        assertEquals(vn.sep490.backend.enums.BookingStatus.NO_SHOW, booking.getStatus());
        assertEquals(vn.sep490.backend.enums.AttendanceStatus.ABSENT, booking.getAttendance());
        verify(bookingRepository, times(1)).save(booking);
    }

    @Test
    void confirmAttendance_NotStartedYet_ThrowsException() {
        User instructor = User.builder().userId(2).email("instructor").build();
        User learner = User.builder().userId(1).email("learner").build();
        Booking booking = Booking.builder()
                .bookingId(10L)
                .instructor(instructor)
                .learner(learner)
                .bookingDate(LocalDate.now().plusDays(2))
                .timeSlot(1)
                .status(vn.sep490.backend.enums.BookingStatus.BOOKED)
                .attendance(vn.sep490.backend.enums.AttendanceStatus.PENDING)
                .build();

        when(userRepository.findByEmail("instructor")).thenReturn(Optional.of(instructor));
        when(bookingRepository.findById(10L)).thenReturn(Optional.of(booking));
        when(instructorProfileRepository.findByUser_UserId(2)).thenReturn(Optional.empty());

        AppException exception = assertThrows(AppException.class, () ->
            bookingService.confirmAttendance(10L, "PRESENT", "instructor")
        );
        assertEquals(ErrorCode.ATTENDANCE_NOT_STARTED, exception.getErrorCode());
    }
}
