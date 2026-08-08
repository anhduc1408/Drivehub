// c:\Code\DoAn\backend\src\test\java\vn\sep490\backend\service\SystemSettingServiceImplTest.java
package vn.sep490.backend.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.sep490.backend.dto.request.SystemSettingRequest;
import vn.sep490.backend.dto.response.BulkCancelResponse;
import vn.sep490.backend.dto.response.SystemSettingResponse;
import vn.sep490.backend.entity.Booking;
import vn.sep490.backend.entity.LearnerProfile;
import vn.sep490.backend.entity.SystemSetting;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.enums.BookingStatus;
import vn.sep490.backend.mapper.SystemSettingMapper;
import vn.sep490.backend.repository.BookingRepository;
import vn.sep490.backend.repository.CancelRequestRepository;
import vn.sep490.backend.repository.LearnerProfileRepository;
import vn.sep490.backend.repository.SystemSettingRepository;
import vn.sep490.backend.service.impl.SystemSettingServiceImpl;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class SystemSettingServiceImplTest {

    @Mock
    private SystemSettingRepository settingRepository;

    @Mock
    private SystemSettingMapper settingMapper;

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private LearnerProfileRepository learnerProfileRepository;

    @Mock
    private CancelRequestRepository cancelRequestRepository;

    @Mock
    private EmailService emailService;

    @InjectMocks
    private SystemSettingServiceImpl service;

    @Test
    void getAllSettings_Success() {
        SystemSetting setting = SystemSetting.builder().settingKey("KEY").settingValue("VAL").build();
        SystemSettingResponse response = new SystemSettingResponse("KEY", "VAL", "Desc");
        
        when(settingRepository.findAll()).thenReturn(Collections.singletonList(setting));
        when(settingMapper.toResponseList(any())).thenReturn(Collections.singletonList(response));

        List<SystemSettingResponse> result = service.getAllSettings();
        
        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals("KEY", result.get(0).settingKey());
    }

    @Test
    void updateSetting_Success_NewSetting() {
        SystemSettingRequest request = new SystemSettingRequest("KEY", "NEW_VAL", "Desc");
        SystemSetting setting = SystemSetting.builder().settingKey("KEY").settingValue("NEW_VAL").description("Desc").build();
        SystemSettingResponse response = new SystemSettingResponse("KEY", "NEW_VAL", "Desc");

        when(settingRepository.findBySettingKey("KEY")).thenReturn(Optional.empty());
        when(settingRepository.save(any(SystemSetting.class))).thenReturn(setting);
        when(settingMapper.toResponse(any(SystemSetting.class))).thenReturn(response);

        SystemSettingResponse result = service.updateSetting(request);

        assertNotNull(result);
        assertEquals("NEW_VAL", result.settingValue());
        verify(settingRepository, times(1)).save(any(SystemSetting.class));
    }

    @Test
    void getSettingValue_Success() {
        SystemSetting setting = SystemSetting.builder().settingKey("KEY").settingValue("VAL").build();
        when(settingRepository.findBySettingKey("KEY")).thenReturn(Optional.of(setting));

        String result = service.getSettingValue("KEY", "DEFAULT");

        assertEquals("VAL", result);
    }

    @Test
    void getSettingValue_FallbackToDefault() {
        when(settingRepository.findBySettingKey("KEY")).thenReturn(Optional.empty());

        String result = service.getSettingValue("KEY", "DEFAULT");

        assertEquals("DEFAULT", result);
    }

    @Test
    void cancelNextWeekBookings_Success() {
        User learner = User.builder().userId(1).email("learner@gmail.com").fullName("Learner").build();
        User instructor = User.builder().userId(2).email("instructor@gmail.com").fullName("Instructor").build();
        LearnerProfile profile = LearnerProfile.builder().user(learner).practiceQuota(10).usedSlots(5).build();
        Booking booking = Booking.builder()
                .bookingId(100L)
                .learner(learner)
                .instructor(instructor)
                .bookingDate(LocalDate.now().plusDays(7))
                .timeSlot(1)
                .status(BookingStatus.BOOKED)
                .build();

        when(bookingRepository.findByBookingDateBetweenAndStatusIn(any(), any(), any()))
                .thenReturn(Collections.singletonList(booking));
        when(learnerProfileRepository.findByUser_UserId(1)).thenReturn(Optional.of(profile));

        BulkCancelResponse result = service.cancelNextWeekBookings();

        assertNotNull(result);
        assertEquals(1, result.cancelledCount());
        assertEquals(BookingStatus.CANCELLED, booking.getStatus());
        assertEquals(4, profile.getUsedSlots());
        verify(bookingRepository, times(1)).save(booking);
        verify(learnerProfileRepository, times(1)).save(profile);
        verify(emailService, times(2)).sendCancelRequestResultEmail(anyString(), anyString(), anyString());
    }
}
