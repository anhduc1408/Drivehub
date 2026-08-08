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
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.multipart.MultipartFile;
import vn.sep490.backend.dto.request.BlogRequest;
import vn.sep490.backend.dto.response.BlogResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.entity.Blog;
import vn.sep490.backend.entity.Role;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.repository.BlogRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.service.UploadService;

import java.io.IOException;
import java.util.Collections;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BlogServiceImplTest {

    @Mock
    private BlogRepository blogRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private UploadService uploadService;

    @InjectMocks
    private BlogServiceImpl blogService;

    private Authentication authentication;
    private SecurityContext securityContext;

    @BeforeEach
    void setUp() {
        authentication = mock(Authentication.class);
        securityContext = mock(SecurityContext.class);
        lenient().when(securityContext.getAuthentication()).thenReturn(authentication);
        SecurityContextHolder.setContext(securityContext);
    }

    private void mockUser(String email, String roleName) {
        lenient().when(authentication.getName()).thenReturn(email);
        lenient().when(authentication.isAuthenticated()).thenReturn(true);
        User user = new User();
        user.setEmail(email);
        user.setFullName("Test User");
        Role r = new Role();
        r.setName(roleName);
        user.setRoles(Set.of(r));
        lenient().when(userRepository.findByEmail(email)).thenReturn(Optional.of(user));
    }

    @Test
    void createBlog_Success_AsDraft() {
        mockUser("sale@drivehub.vn", "SALE");
        BlogRequest request = BlogRequest.builder()
                .title("Draft Title")
                .content("")
                .category("")
                .status("DRAFT")
                .build();

        Blog blog = Blog.builder()
                .blogId(1L)
                .title("Draft Title")
                .content("")
                .category("")
                .status("DRAFT")
                .authorName("Test User")
                .build();
        blog.setCreatedBy("sale@drivehub.vn");

        when(blogRepository.save(any(Blog.class))).thenReturn(blog);

        BlogResponse response = blogService.createBlog(request, null);

        assertNotNull(response);
        assertEquals("DRAFT", response.getStatus());
        assertEquals("Draft Title", response.getTitle());
    }

    @Test
    void createBlog_Success_AsPending() {
        mockUser("sale@drivehub.vn", "SALE");
        BlogRequest request = BlogRequest.builder()
                .title("Official Title")
                .content("<p>Hello World</p>")
                .category("News")
                .status("PENDING")
                .build();

        Blog blog = Blog.builder()
                .blogId(1L)
                .title("Official Title")
                .content("<p>Hello World</p>")
                .category("News")
                .status("PENDING")
                .authorName("Test User")
                .build();
        blog.setCreatedBy("sale@drivehub.vn");

        when(blogRepository.save(any(Blog.class))).thenReturn(blog);

        BlogResponse response = blogService.createBlog(request, null);

        assertNotNull(response);
        assertEquals("PENDING", response.getStatus());
        assertEquals("Official Title", response.getTitle());
    }

    @Test
    void createBlog_ThrowsFieldsRequired_WhenNonDraftMissingFields() {
        mockUser("sale@drivehub.vn", "SALE");
        BlogRequest request = BlogRequest.builder()
                .title("Title")
                .content("") // missing content
                .category("News")
                .status("PENDING")
                .build();

        AppException ex = assertThrows(AppException.class, () -> blogService.createBlog(request, null));
        assertEquals(ErrorCode.BLOG_FIELDS_REQUIRED, ex.getErrorCode());
    }

    @Test
    void createBlog_ThrowsImageInvalid_WhenImageTooLarge() {
        mockUser("sale@drivehub.vn", "SALE");
        BlogRequest request = BlogRequest.builder()
                .title("Draft Title")
                .status("DRAFT")
                .build();

        MultipartFile image = mock(MultipartFile.class);
        when(image.isEmpty()).thenReturn(false);
        when(image.getSize()).thenReturn(6 * 1024 * 1024L); // 6MB

        AppException ex = assertThrows(AppException.class, () -> blogService.createBlog(request, image));
        assertEquals(ErrorCode.BLOG_IMAGE_INVALID, ex.getErrorCode());
    }

    @Test
    void updateBlog_Success_ForcePending_ForSale() {
        mockUser("sale@drivehub.vn", "SALE");
        BlogRequest request = BlogRequest.builder()
                .title("Updated Title")
                .content("<p>Hello</p>")
                .category("News")
                .status("VISIBLE") // Attempt to make visible
                .build();

        Blog blog = Blog.builder()
                .blogId(1L)
                .title("Old Title")
                .content("<p>Old</p>")
                .category("News")
                .status("VISIBLE")
                .authorName("Test User")
                .build();
        blog.setCreatedBy("sale@drivehub.vn");
        blog.setIsActive(true);

        when(blogRepository.findById(1L)).thenReturn(Optional.of(blog));
        when(blogRepository.save(any(Blog.class))).thenAnswer(i -> i.getArgument(0));

        BlogResponse response = blogService.updateBlog(1L, request, null);

        assertNotNull(response);
        assertEquals("PENDING", response.getStatus()); // Force pending for Sale
        assertEquals("Updated Title", response.getTitle());
    }

    @Test
    void updateBlog_Success_BypassApproval_ForManager() {
        mockUser("manager@drivehub.vn", "MANAGER");
        BlogRequest request = BlogRequest.builder()
                .title("Updated Title")
                .content("<p>Hello</p>")
                .category("News")
                .publishNow(true) // Bypass
                .build();

        Blog blog = Blog.builder()
                .blogId(1L)
                .title("Old Title")
                .content("<p>Old</p>")
                .category("News")
                .status("PENDING")
                .authorName("Test User")
                .build();
        blog.setCreatedBy("sale@drivehub.vn");
        blog.setIsActive(true);

        when(blogRepository.findById(1L)).thenReturn(Optional.of(blog));
        when(blogRepository.save(any(Blog.class))).thenAnswer(i -> i.getArgument(0));

        BlogResponse response = blogService.updateBlog(1L, request, null);

        assertNotNull(response);
        assertEquals("VISIBLE", response.getStatus()); // Visible via bypass
    }

    @Test
    void updateBlog_ThrowsEditDenied_WhenNotAuthor() {
        mockUser("sale1@drivehub.vn", "SALE");
        BlogRequest request = BlogRequest.builder()
                .title("Updated Title")
                .content("<p>Hello</p>")
                .category("News")
                .build();

        Blog blog = Blog.builder()
                .blogId(1L)
                .title("Old Title")
                .status("VISIBLE")
                .build();
        blog.setCreatedBy("sale2@drivehub.vn"); // Different author
        blog.setIsActive(true);

        when(blogRepository.findById(1L)).thenReturn(Optional.of(blog));

        AppException ex = assertThrows(AppException.class, () -> blogService.updateBlog(1L, request, null));
        assertEquals(ErrorCode.BLOG_EDIT_DENIED, ex.getErrorCode());
    }

    @Test
    void reviewBlog_Success_ByManager() {
        mockUser("manager@drivehub.vn", "MANAGER");
        Blog blog = Blog.builder()
                .blogId(1L)
                .title("Pending Title")
                .status("PENDING")
                .build();
        blog.setIsActive(true);

        when(blogRepository.findById(1L)).thenReturn(Optional.of(blog));
        when(blogRepository.save(any(Blog.class))).thenAnswer(i -> i.getArgument(0));

        BlogResponse response = blogService.reviewBlog(1L, "VISIBLE");

        assertNotNull(response);
        assertEquals("VISIBLE", response.getStatus());
    }

    @Test
    void reviewBlog_ThrowsAccessDenied_WhenNotAuthorized() {
        mockUser("sale@drivehub.vn", "SALE");

        assertThrows(AccessDeniedException.class, () -> blogService.reviewBlog(1L, "VISIBLE"));
    }
}
