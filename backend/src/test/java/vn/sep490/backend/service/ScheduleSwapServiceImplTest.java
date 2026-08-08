// c:\Code\DoAn\backend\src\test\java\vn\sep490\backend\service\ScheduleSwapServiceImplTest.java
package vn.sep490.backend.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.sep490.backend.dto.request.ScheduleSwapRequestDto;
import vn.sep490.backend.dto.response.ScheduleSwapResponseDto;
import vn.sep490.backend.entity.NotificationCampaign;
import vn.sep490.backend.entity.Role;
import vn.sep490.backend.entity.ScheduleSwapRequest;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.enums.RequestStatus;
import vn.sep490.backend.enums.SwapType;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.ScheduleSwapMapper;
import vn.sep490.backend.repository.NotificationCampaignRepository;
import vn.sep490.backend.repository.ScheduleSwapRepository;
import vn.sep490.backend.repository.UserNotificationRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.service.impl.ScheduleSwapServiceImpl;

import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class ScheduleSwapServiceImplTest {

    @Mock
    private ScheduleSwapRepository scheduleSwapRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private NotificationCampaignRepository campaignRepository;

    @Mock
    private UserNotificationRepository userNotificationRepository;

    @Mock
    private ScheduleSwapMapper scheduleSwapMapper;

    @Mock
    private EmailService emailService;

    @InjectMocks
    private ScheduleSwapServiceImpl scheduleSwapService;

    @Test
    void createSwapRequest_Success() {
        ScheduleSwapRequestDto requestDto = new ScheduleSwapRequestDto(2, "SLOT", LocalDate.now().plusDays(2), 3, "Đổi lịch bận");
        
        Role instructorRole = Role.builder().name("INSTRUCTOR").build();
        User sender = User.builder().userId(1).email("sender@gmail.com").fullName("Sender").roles(Set.of(instructorRole)).build();
        User receiver = User.builder().userId(2).email("receiver@gmail.com").fullName("Receiver").roles(Set.of(instructorRole)).build();

        ScheduleSwapRequest swapRequest = ScheduleSwapRequest.builder()
                .swapRequestId(100L)
                .sender(sender)
                .receiver(receiver)
                .swapType(SwapType.SLOT)
                .targetDate(requestDto.targetDate())
                .timeSlot(3)
                .status(RequestStatus.PENDING)
                .build();

        ScheduleSwapResponseDto responseDto = new ScheduleSwapResponseDto(
                100L, 1, "Sender", 2, "Receiver", "SLOT", requestDto.targetDate(), 3, "Đổi lịch bận", "PENDING", null
        );

        when(userRepository.findByEmail("sender@gmail.com")).thenReturn(Optional.of(sender));
        when(userRepository.findById(2)).thenReturn(Optional.of(receiver));
        when(scheduleSwapRepository.existsPendingRequest(eq(1), any(SwapType.class), any(LocalDate.class), anyInt(), any(RequestStatus.class)))
                .thenReturn(false);
        when(scheduleSwapRepository.save(any(ScheduleSwapRequest.class))).thenReturn(swapRequest);
        when(campaignRepository.save(any(NotificationCampaign.class))).thenReturn(new NotificationCampaign());
        when(scheduleSwapMapper.toResponseDto(any(ScheduleSwapRequest.class))).thenReturn(responseDto);

        ScheduleSwapResponseDto result = scheduleSwapService.createSwapRequest(requestDto, "sender@gmail.com");

        assertNotNull(result);
        assertEquals(100L, result.swapRequestId());
        assertEquals("Sender", result.senderName());
        assertEquals("Receiver", result.receiverName());
        verify(scheduleSwapRepository, times(1)).save(any(ScheduleSwapRequest.class));
        verify(campaignRepository, times(1)).save(any(NotificationCampaign.class));
        verify(userNotificationRepository, times(1)).save(any());
    }

    @Test
    void createSwapRequest_CannotSwapWithSelf_ThrowsException() {
        ScheduleSwapRequestDto requestDto = new ScheduleSwapRequestDto(1, "SLOT", LocalDate.now().plusDays(2), 3, "Đổi lịch bận");
        
        Role instructorRole = Role.builder().name("INSTRUCTOR").build();
        User sender = User.builder().userId(1).email("sender@gmail.com").fullName("Sender").roles(Set.of(instructorRole)).build();

        when(userRepository.findByEmail("sender@gmail.com")).thenReturn(Optional.of(sender));
        when(userRepository.findById(1)).thenReturn(Optional.of(sender));

        AppException exception = assertThrows(AppException.class, () ->
            scheduleSwapService.createSwapRequest(requestDto, "sender@gmail.com")
        );
        assertEquals(ErrorCode.CANNOT_SWAP_WITH_SELF, exception.getErrorCode());
    }

    @Test
    void createSwapRequest_ReceiverNotInstructor_ThrowsException() {
        ScheduleSwapRequestDto requestDto = new ScheduleSwapRequestDto(2, "SLOT", LocalDate.now().plusDays(2), 3, "Đổi lịch bận");
        
        Role learnerRole = Role.builder().name("LEARNER").build();
        Role instructorRole = Role.builder().name("INSTRUCTOR").build();
        User sender = User.builder().userId(1).email("sender@gmail.com").roles(Set.of(instructorRole)).build();
        User receiver = User.builder().userId(2).email("receiver@gmail.com").roles(Set.of(learnerRole)).build();

        when(userRepository.findByEmail("sender@gmail.com")).thenReturn(Optional.of(sender));
        when(userRepository.findById(2)).thenReturn(Optional.of(receiver));

        AppException exception = assertThrows(AppException.class, () ->
            scheduleSwapService.createSwapRequest(requestDto, "sender@gmail.com")
        );
        assertEquals(ErrorCode.RECEIVER_NOT_INSTRUCTOR, exception.getErrorCode());
    }

    @Test
    void createSwapRequest_DuplicatePendingRequest_ThrowsException() {
        ScheduleSwapRequestDto requestDto = new ScheduleSwapRequestDto(2, "SLOT", LocalDate.now().plusDays(2), 3, "Đổi lịch bận");
        
        Role instructorRole = Role.builder().name("INSTRUCTOR").build();
        User sender = User.builder().userId(1).email("sender@gmail.com").roles(Set.of(instructorRole)).build();
        User receiver = User.builder().userId(2).email("receiver@gmail.com").roles(Set.of(instructorRole)).build();

        when(userRepository.findByEmail("sender@gmail.com")).thenReturn(Optional.of(sender));
        when(userRepository.findById(2)).thenReturn(Optional.of(receiver));
        when(scheduleSwapRepository.existsPendingRequest(eq(1), any(SwapType.class), any(LocalDate.class), anyInt(), any(RequestStatus.class)))
                .thenReturn(true);

        AppException exception = assertThrows(AppException.class, () ->
            scheduleSwapService.createSwapRequest(requestDto, "sender@gmail.com")
        );
        assertEquals(ErrorCode.SWAP_REQUEST_EXISTS, exception.getErrorCode());
    }

    @Test
    void getPendingRequests_Success() {
        User currentUser = User.builder().userId(1).email("sender@gmail.com").build();
        ScheduleSwapRequest swapRequest = ScheduleSwapRequest.builder()
                .swapRequestId(100L)
                .sender(currentUser)
                .receiver(currentUser)
                .swapType(SwapType.SLOT)
                .status(RequestStatus.PENDING)
                .build();
        
        ScheduleSwapResponseDto responseDto = new ScheduleSwapResponseDto(
                100L, 1, "Sender", 1, "Sender", "SLOT", LocalDate.now(), 3, "Ghi chú", "PENDING", null
        );

        when(userRepository.findByEmail("sender@gmail.com")).thenReturn(Optional.of(currentUser));
        when(scheduleSwapRepository.findBySenderUserIdOrReceiverUserIdOrderByCreatedAtDesc(1, 1))
                .thenReturn(Collections.singletonList(swapRequest));
        when(scheduleSwapMapper.toResponseDto(swapRequest)).thenReturn(responseDto);

        List<ScheduleSwapResponseDto> result = scheduleSwapService.getPendingRequests("sender@gmail.com");

        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals(100L, result.get(0).swapRequestId());
    }
}
