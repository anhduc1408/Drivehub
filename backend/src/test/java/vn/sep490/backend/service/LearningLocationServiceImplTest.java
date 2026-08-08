// c:\Code\DoAn\backend\src\test\java\vn\sep490\backend\service\LearningLocationServiceImplTest.java
package vn.sep490.backend.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import vn.sep490.backend.constant.PredefinedRole;
import vn.sep490.backend.dto.request.InstructorAssignmentRequest;
import vn.sep490.backend.dto.request.LearningLocationRequest;
import vn.sep490.backend.dto.response.InstructorProfileResponse;
import vn.sep490.backend.dto.response.LearningLocationResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.entity.Course;
import vn.sep490.backend.entity.InstructorProfile;
import vn.sep490.backend.entity.LearningLocation;
import vn.sep490.backend.entity.Role;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.LearningLocationMapper;
import vn.sep490.backend.repository.CourseRepository;
import vn.sep490.backend.repository.InstructorProfileRepository;
import vn.sep490.backend.repository.LearningLocationRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.service.impl.LearningLocationServiceImpl;

import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class LearningLocationServiceImplTest {

    @Mock
    private LearningLocationRepository learningLocationRepository;

    @Mock
    private InstructorProfileRepository instructorProfileRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private CourseRepository courseRepository;

    @Mock
    private LearningLocationMapper learningLocationMapper;

    @InjectMocks
    private LearningLocationServiceImpl learningLocationService;

    @Test
    void createLocation_Success() {
        LearningLocationRequest request = new LearningLocationRequest("Cầu Giấy", "Sân Cầu Giấy 1", "Hà Nội", "https://google.com/maps", null, null);
        LearningLocation location = LearningLocation.builder()
                .learningLocationId(1L)
                .areaName("Cầu Giấy")
                .yardName("Sân Cầu Giấy 1")
                .address("Hà Nội")
                .googleMapUrl("https://google.com/maps")
                .build();
        LearningLocationResponse response = new LearningLocationResponse(
                1L, "Cầu Giấy", "Sân Cầu Giấy 1", "Hà Nội", "https://google.com/maps",
                null, null, null, null, null, null, true
        );

        when(learningLocationRepository.existsByYardNameAndIsActiveTrue(anyString())).thenReturn(false);
        when(learningLocationMapper.toEntity(any(LearningLocationRequest.class))).thenReturn(location);
        when(learningLocationRepository.save(any(LearningLocation.class))).thenReturn(location);
        when(learningLocationMapper.toResponse(any(LearningLocation.class))).thenReturn(response);

        LearningLocationResponse result = learningLocationService.createLocation(request);

        assertNotNull(result);
        assertEquals("Sân Cầu Giấy 1", result.yardName());
        verify(learningLocationRepository, times(1)).save(any(LearningLocation.class));
    }

    @Test
    void createLocation_DuplicateYardName_ThrowsException() {
        LearningLocationRequest request = new LearningLocationRequest("Cầu Giấy", "Sân Cầu Giấy 1", "Hà Nội", "https://google.com/maps", null, null);

        when(learningLocationRepository.existsByYardNameAndIsActiveTrue(anyString())).thenReturn(true);

        AppException ex = assertThrows(AppException.class, () -> learningLocationService.createLocation(request));
        assertEquals(ErrorCode.LEARNING_LOCATION_EXISTED, ex.getErrorCode());
    }

    @Test
    void updateLocation_Success() {
        LearningLocationRequest request = new LearningLocationRequest("Cầu Giấy Updated", "Sân Cầu Giấy 2", "Hà Nội", "https://google.com/maps", null, null);
        LearningLocation existing = LearningLocation.builder()
                .learningLocationId(1L)
                .areaName("Cầu Giấy")
                .yardName("Sân Cầu Giấy 1")
                .address("Hà Nội")
                .googleMapUrl("https://google.com/maps")
                .build();
        existing.setIsActive(true);

        LearningLocationResponse response = new LearningLocationResponse(
                1L, "Cầu Giấy Updated", "Sân Cầu Giấy 2", "Hà Nội", "https://google.com/maps",
                null, null, null, null, null, null, true
        );

        when(learningLocationRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(learningLocationRepository.existsByYardNameAndIsActiveTrue("Sân Cầu Giấy 2")).thenReturn(false);
        when(learningLocationRepository.save(any(LearningLocation.class))).thenReturn(existing);
        when(learningLocationMapper.toResponse(any(LearningLocation.class))).thenReturn(response);

        LearningLocationResponse result = learningLocationService.updateLocation(1L, request);

        assertNotNull(result);
        assertEquals("Sân Cầu Giấy 2", result.yardName());
    }

    @Test
    void deleteLocation_Success() {
        LearningLocation existing = LearningLocation.builder()
                .learningLocationId(1L)
                .areaName("Cầu Giấy")
                .yardName("Sân Cầu Giấy 1")
                .build();
        existing.setIsActive(true);

        when(learningLocationRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(instructorProfileRepository.findByLearningLocation_LearningLocationId(1L)).thenReturn(Collections.emptyList());

        learningLocationService.deleteLocation(1L);

        assertFalse(existing.getIsActive());
        verify(learningLocationRepository, times(1)).save(existing);
    }

    @Test
    void assignInstructor_Success() {
        LearningLocation location = LearningLocation.builder().learningLocationId(1L).build();
        location.setIsActive(true);

        Role instructorRole = Role.builder().name(PredefinedRole.INSTRUCTOR_ROLE).build();
        User instructor = User.builder().userId(10).roles(Set.of(instructorRole)).build();
        Course course = Course.builder().courseId(5L).name("B2 Course").build();

        InstructorAssignmentRequest request = new InstructorAssignmentRequest(10, 5L);

        when(learningLocationRepository.findById(1L)).thenReturn(Optional.of(location));
        when(userRepository.findById(10)).thenReturn(Optional.of(instructor));
        when(courseRepository.findById(5L)).thenReturn(Optional.of(course));
        when(instructorProfileRepository.findByUser_UserId(10)).thenReturn(Optional.empty());

        learningLocationService.assignInstructor(1L, request);

        verify(instructorProfileRepository, times(1)).save(any(InstructorProfile.class));
    }

    @Test
    void resolveMapUrl_RawCoordinates_Success() {
        String input = "21.01208180373159, 105.52422704972366";
        String resolved = learningLocationService.resolveMapUrl(input);
        assertEquals("21.01208180373159,105.52422704972366", resolved);
    }

    @Test
    void resolveMapUrl_GoogleMapsUrlWithCoords_Success() {
        String input = "https://www.google.com/maps/place/Nam+Trung+Yen/@21.0034604,105.7876873,15z/data=...";
        String resolved = learningLocationService.resolveMapUrl(input);
        assertEquals("21.0034604,105.7876873", resolved);
    }
}
