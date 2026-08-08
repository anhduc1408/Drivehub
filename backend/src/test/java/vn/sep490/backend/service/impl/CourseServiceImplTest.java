package vn.sep490.backend.service.impl;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import vn.sep490.backend.dto.request.CourseRequest;
import vn.sep490.backend.dto.response.CourseResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.entity.Course;
import vn.sep490.backend.enums.CourseStatus;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.mapper.CourseMapper;
import vn.sep490.backend.mapper.PublicCourseMapper;
import vn.sep490.backend.repository.CourseRepository;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CourseServiceImplTest {

    @Mock
    private CourseRepository courseRepository;

    @Mock
    private CourseMapper courseMapper;

    @Mock
    private PublicCourseMapper publicCourseMapper;

    @Mock
    private jakarta.validation.Validator validator;

    @Mock
    private vn.sep490.backend.service.EmailService emailService;

    @InjectMocks
    private CourseServiceImpl courseService;

    private Authentication authentication;
    private SecurityContext securityContext;

    @BeforeEach
    void setUp() {
        authentication = mock(Authentication.class);
        securityContext = mock(SecurityContext.class);
        lenient().when(securityContext.getAuthentication()).thenReturn(authentication);
        SecurityContextHolder.setContext(securityContext);
        lenient().when(validator.validate(any(), (Class<?>[]) any())).thenReturn(Collections.emptySet());
    }

    private void mockUser(String username, boolean isOwner) {
        lenient().when(authentication.getName()).thenReturn(username);
        if (isOwner) {
            lenient().when(authentication.getAuthorities()).thenAnswer(invocation -> 
                Collections.singletonList((org.springframework.security.core.GrantedAuthority) () -> "ROLE_OWNER"));
        } else {
            lenient().when(authentication.getAuthorities()).thenAnswer(invocation -> 
                Collections.singletonList((org.springframework.security.core.GrantedAuthority) () -> "ROLE_MANAGER"));
        }
    }

    @Test
    void createCourse_Success() {
        mockUser("manager1", false);
        CourseRequest request = new CourseRequest(vn.sep490.backend.enums.CourseCategory.B, "Test Course", "Desc", "Content", "10h", BigDecimal.valueOf(100), "img.png", "note", "APPROVED", 0L, null);
        Course entity = new Course();
        entity.setCourseId(1L);
        CourseResponse response = new CourseResponse(1L, vn.sep490.backend.enums.CourseCategory.B, "Test", "Test", "Test", "Test", java.math.BigDecimal.ZERO, "Test", "Test", "Test", null, null, null, "user", "user", null, null, null, null, 1, null, null, null);

        when(courseMapper.toEntity(request)).thenReturn(entity);
        when(courseRepository.save(entity)).thenReturn(entity);
        when(courseMapper.toResponse(entity, null)).thenReturn(response);

        CourseResponse result = courseService.createCourse(request, null);

        assertNotNull(result);
        assertEquals(1L, result.courseId());
    }

    @Test
    void createCourse_ThrowsAccessDenied_WhenOwner() {
        mockUser("owner1", true);
        CourseRequest request = new CourseRequest(vn.sep490.backend.enums.CourseCategory.B, "Test Course", "Desc", "Content", "10h", BigDecimal.valueOf(100), "img.png", "note", "APPROVED", 0L, null);

        assertThrows(AccessDeniedException.class, () -> courseService.createCourse(request, null));
    }

    @Test
    void getCourseById_Success() {
        mockUser("manager1", false);
        Course entity = new Course();
        entity.setCourseId(1L);
        entity.setCreatedBy("manager1");
        
        CourseResponse response = new CourseResponse(1L, vn.sep490.backend.enums.CourseCategory.B, "Test", "Test", "Test", "Test", java.math.BigDecimal.ZERO, "Test", "Test", "Test", null, null, null, "user", "user", null, null, null, null, 1, null, null, null);

        when(courseRepository.findById(1L)).thenReturn(Optional.of(entity));
        when(courseMapper.toResponse(entity, null)).thenReturn(response);

        CourseResponse result = courseService.getCourseById(1L);

        assertNotNull(result);
        assertEquals(1L, result.courseId());
    }

    @Test
    void getCourseById_SuccessEvenWhenDifferentCreator() {
        // getCourseById is a read-only lookup — it does NOT enforce creator ownership.
        // Any authenticated user (manager, owner) can fetch a course by ID.
        mockUser("manager1", false);
        Course entity = new Course();
        entity.setCourseId(1L);
        entity.setCreatedBy("manager2"); // different creator — should still succeed

        CourseResponse response = new CourseResponse(1L, vn.sep490.backend.enums.CourseCategory.B, "Test", "Test", "Test", "Test", java.math.BigDecimal.ZERO, "Test", "Test", "Test", null, null, null, "user", "user", null, null, null, null, 1, null, null, null);

        when(courseRepository.findById(1L)).thenReturn(Optional.of(entity));
        when(courseMapper.toResponse(entity, null)).thenReturn(response);

        // Should succeed — no AccessDeniedException
        CourseResponse result = courseService.getCourseById(1L);
        assertNotNull(result);
        assertEquals(1L, result.courseId());
    }

    @Test
    void getCourseById_ThrowsException_WhenNotFound() {
        mockUser("manager1", false);

        when(courseRepository.findById(1L)).thenReturn(Optional.empty());

        assertThrows(AppException.class, () -> courseService.getCourseById(1L));
    }

    @Test
    void getCourses_Success() {
        mockUser("manager1", false);
        Course entity = new Course();
        entity.setCourseId(1L);
        Page<Course> page = new PageImpl<>(Collections.singletonList(entity));

        CourseResponse response = new CourseResponse(1L, vn.sep490.backend.enums.CourseCategory.B, "Test", "Test", "Test", "Test", java.math.BigDecimal.ZERO, "Test", "Test", "Test", null, null, null, "user", "user", null, null, null, null, 1, null, null, null);

        when(courseRepository.findByCreatedByAndFilters(eq("manager1"), eq(null), eq(null), eq(null), eq(vn.sep490.backend.enums.CourseCategory.B), any(Pageable.class))).thenReturn(page);
        when(courseMapper.toResponse(entity, null)).thenReturn(response);

        PageResponse<CourseResponse> result = courseService.getCourses(org.springframework.data.domain.PageRequest.of(0, 10), null, null, null, vn.sep490.backend.enums.CourseCategory.B);

        assertNotNull(result);
        assertEquals(1, result.getData().size());
        assertEquals(1L, result.getData().get(0).courseId());
    }

    @Test
    void getPendingApprovals_Success() {
        mockUser("owner1", true);
        Course entity = new Course();
        entity.setCourseId(1L);
        Page<Course> page = new PageImpl<>(Collections.singletonList(entity));

        CourseResponse response = new CourseResponse(1L, vn.sep490.backend.enums.CourseCategory.B, "Test", "Test", "Test", "Test", java.math.BigDecimal.ZERO, "Test", "Test", "Test", null, null, null, "user", "user", null, null, null, null, 1, null, null, null);

        when(courseRepository.findPendingApprovals(eq("NEW"), any(Pageable.class))).thenReturn(page);
        when(courseMapper.toResponse(entity, null)).thenReturn(response);

        PageResponse<CourseResponse> result = courseService.getPendingApprovals(org.springframework.data.domain.PageRequest.of(0, 10), "NEW");

        assertNotNull(result);
        assertEquals(1, result.getData().size());
        assertEquals(1L, result.getData().get(0).courseId());
    }

    @Test
    void reviewCourse_Success_ApproveNew() {
        mockUser("owner1", true);
        vn.sep490.backend.dto.request.CourseReviewRequest request = new vn.sep490.backend.dto.request.CourseReviewRequest("APPROVE", null, 0L);
        Course entity = new Course();
        entity.setCourseId(1L);
        entity.setVersion(0);
        entity.setStatus(CourseStatus.PENDING_APPROVAL);

        CourseResponse response = new CourseResponse(1L, vn.sep490.backend.enums.CourseCategory.B, "Test", "Test", "Test", "Test", java.math.BigDecimal.ZERO, "Test", "Test", "Test", null, null, null, "user", "user", null, null, null, null, 1, null, null, null);

        when(courseRepository.findById(1L)).thenReturn(Optional.of(entity));
        when(courseRepository.save(entity)).thenReturn(entity);
        when(courseMapper.toResponse(entity, null)).thenReturn(response);

        CourseResponse result = courseService.reviewCourse(1L, request);

        assertEquals(CourseStatus.PUBLISHED, entity.getStatus());
        assertNotNull(result);
        assertEquals(1L, result.courseId());
    }

    @Test
    void reviewCourse_Success_RejectNew() {
        mockUser("owner1", true);
        vn.sep490.backend.dto.request.CourseReviewRequest request = new vn.sep490.backend.dto.request.CourseReviewRequest("REJECT", "Thiếu thông tin", 0L);
        Course entity = new Course();
        entity.setCourseId(1L);
        entity.setVersion(0);
        entity.setStatus(CourseStatus.PENDING_APPROVAL);

        CourseResponse response = new CourseResponse(1L, vn.sep490.backend.enums.CourseCategory.B, "Test", "Test", "Test", "Test", java.math.BigDecimal.ZERO, "Test", "Test", "Test", null, null, null, "user", "user", null, null, null, null, 1, null, null, null);

        when(courseRepository.findById(1L)).thenReturn(Optional.of(entity));
        when(courseRepository.save(entity)).thenReturn(entity);
        when(courseMapper.toResponse(entity, null)).thenReturn(response);

        CourseResponse result = courseService.reviewCourse(1L, request);

        assertEquals(CourseStatus.REJECTED, entity.getStatus());
        assertEquals("Thiếu thông tin", entity.getRejectionNote());
        assertNotNull(result);
    }

    @Test
    void reviewCourse_ThrowsException_RejectMissingNote() {
        mockUser("owner1", true);
        vn.sep490.backend.dto.request.CourseReviewRequest request = new vn.sep490.backend.dto.request.CourseReviewRequest("REJECT", "", 0L);
        Course entity = new Course();
        entity.setCourseId(1L);
        entity.setVersion(0);
        entity.setStatus(CourseStatus.PENDING_APPROVAL);

        when(courseRepository.findById(1L)).thenReturn(Optional.of(entity));

        assertThrows(IllegalArgumentException.class, () -> courseService.reviewCourse(1L, request));
    }
}
