// backend/src/test/java/vn/sep490/backend/service/ExamLocationServiceTest.java
package vn.sep490.backend.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import vn.sep490.backend.dto.request.ExamLocationRequest;
import vn.sep490.backend.dto.response.ExamLocationResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.entity.ExamLocation;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.enums.ExamLocationStatus;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.ExamLocationMapper;
import vn.sep490.backend.repository.ExamLocationRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.service.impl.ExamLocationServiceImpl;

import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ExamLocationServiceTest {

    @Mock
    private ExamLocationRepository examLocationRepository;

    @Mock
    private UserRepository userRepository;

    @Spy
    private ExamLocationMapper examLocationMapper;

    @InjectMocks
    private ExamLocationServiceImpl examLocationService;

    private User currentUser;
    private ExamLocation examLocation;
    private ExamLocationRequest validRequest;

    @BeforeEach
    void setUp() {
        currentUser = User.builder()
                .userId(1)
                .email("test@gmail.com")
                .fullName("Test Manager")
                .build();

        examLocation = ExamLocation.builder()
                .examLocationId(1L)
                .name("Sân thi số 1")
                .address("Hà Nội")
                .googleMapUrl("https://google.com/maps/place/1")
                .image("image1.png")
                .status(ExamLocationStatus.ACTIVE)
                .build();
        examLocation.setIsActive(true);

        validRequest = new ExamLocationRequest(
                "Sân thi số 1",
                "Hà Nội",
                "https://google.com/maps/place/1",
                "image1.png",
                "ACTIVE"
        );

        // Mock SecurityContext
        Authentication authentication = mock(Authentication.class);
        SecurityContext securityContext = mock(SecurityContext.class);
        lenient().when(securityContext.getAuthentication()).thenReturn(authentication);
        lenient().when(authentication.getName()).thenReturn("test@gmail.com");
        SecurityContextHolder.setContext(securityContext);
    }

    @Test
    void create_success() {
        when(userRepository.findByEmail("test@gmail.com")).thenReturn(Optional.of(currentUser));
        when(examLocationRepository.existsByNameAndIsActiveTrue(anyString())).thenReturn(false);
        when(examLocationRepository.save(any(ExamLocation.class))).thenReturn(examLocation);

        ExamLocationResponse response = examLocationService.create(validRequest);

        assertNotNull(response);
        assertEquals("Sân thi số 1", response.name());
        assertEquals("ACTIVE", response.status());
        verify(examLocationRepository, times(1)).save(any(ExamLocation.class));
    }

    @Test
    void create_existedName_throwsAppException() {
        when(examLocationRepository.existsByNameAndIsActiveTrue(anyString())).thenReturn(true);

        AppException exception = assertThrows(AppException.class, () -> examLocationService.create(validRequest));
        assertEquals(ErrorCode.EXAM_LOCATION_EXISTED, exception.getErrorCode());
        verify(examLocationRepository, never()).save(any(ExamLocation.class));
    }

    @Test
    void create_invalidMapUrl_throwsAppException() {
        ExamLocationRequest invalidUrlRequest = new ExamLocationRequest(
                "Sân thi mới",
                "Hà Nội",
                "invalid-url",
                "image1.png",
                "ACTIVE"
        );
        when(examLocationRepository.existsByNameAndIsActiveTrue(anyString())).thenReturn(false);

        AppException exception = assertThrows(AppException.class, () -> examLocationService.create(invalidUrlRequest));
        assertEquals(ErrorCode.EXAM_LOCATION_MAP_URL_INVALID, exception.getErrorCode());
    }

    @Test
    void update_success() {
        when(userRepository.findByEmail("test@gmail.com")).thenReturn(Optional.of(currentUser));
        when(examLocationRepository.findByExamLocationIdAndIsActiveTrue(1L)).thenReturn(Optional.of(examLocation));
        when(examLocationRepository.save(any(ExamLocation.class))).thenReturn(examLocation);

        ExamLocationRequest updateRequest = new ExamLocationRequest(
                "Sân thi số 2",
                "Hải Phòng",
                "https://google.com/maps/place/2",
                "image2.png",
                "ACTIVE"
        );

        when(examLocationRepository.existsByNameAndExamLocationIdNotAndIsActiveTrue(eq("Sân thi số 2"), eq(1L))).thenReturn(false);

        ExamLocationResponse response = examLocationService.update(1L, updateRequest);

        assertNotNull(response);
        verify(examLocationRepository, times(1)).save(any(ExamLocation.class));
    }

    @Test
    void update_notFound_throwsAppException() {
        when(examLocationRepository.findByExamLocationIdAndIsActiveTrue(1L)).thenReturn(Optional.empty());

        AppException exception = assertThrows(AppException.class, () -> examLocationService.update(1L, validRequest));
        assertEquals(ErrorCode.EXAM_LOCATION_NOT_FOUND, exception.getErrorCode());
    }

    @Test
    void update_archivedLocation_throwsAppException() {
        examLocation.setStatus(ExamLocationStatus.ARCHIVED);
        when(examLocationRepository.findByExamLocationIdAndIsActiveTrue(1L)).thenReturn(Optional.of(examLocation));

        assertThrows(AppException.class, () -> examLocationService.update(1L, validRequest));
    }

    @Test
    void toggleStatus_success() {
        when(userRepository.findByEmail("test@gmail.com")).thenReturn(Optional.of(currentUser));
        when(examLocationRepository.findByExamLocationIdAndIsActiveTrue(1L)).thenReturn(Optional.of(examLocation));
        when(examLocationRepository.save(any(ExamLocation.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ExamLocationResponse response = examLocationService.toggleStatus(1L);

        assertNotNull(response);
        assertEquals("INACTIVE", response.status());
    }

    @Test
    void delete_success() {
        when(userRepository.findByEmail("test@gmail.com")).thenReturn(Optional.of(currentUser));
        when(examLocationRepository.findByExamLocationIdAndIsActiveTrue(1L)).thenReturn(Optional.of(examLocation));
        when(examLocationRepository.save(any(ExamLocation.class))).thenAnswer(invocation -> invocation.getArgument(0));

        assertDoesNotThrow(() -> examLocationService.delete(1L));
        assertEquals(ExamLocationStatus.ARCHIVED, examLocation.getStatus());
        assertFalse(examLocation.getIsActive());
    }

    @Test
    void getById_success() {
        when(examLocationRepository.findByExamLocationIdAndIsActiveTrue(1L)).thenReturn(Optional.of(examLocation));

        ExamLocationResponse response = examLocationService.getById(1L);

        assertNotNull(response);
        assertEquals("Sân thi số 1", response.name());
    }

    @Test
    void getAll_withFilters() {
        Pageable pageable = PageRequest.of(0, 10);
        Page<ExamLocation> page = new PageImpl<>(List.of(examLocation));

        when(examLocationRepository.findAllByNameContainingIgnoreCaseOrAddressContainingIgnoreCaseAndStatusAndIsActiveTrue(
                anyString(), anyString(), any(ExamLocationStatus.class), any(Pageable.class)
        )).thenReturn(page);

        PageResponse<ExamLocationResponse> response = examLocationService.getAll("Sân thi", "ACTIVE", pageable);

        assertNotNull(response);
        assertEquals(1, response.getTotalElements());
        assertEquals(1, response.getData().size());
    }
}
