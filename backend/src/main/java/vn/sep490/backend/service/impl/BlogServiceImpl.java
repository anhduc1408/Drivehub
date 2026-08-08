package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jsoup.Jsoup;
import org.jsoup.safety.Safelist;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import vn.sep490.backend.dto.request.BlogRequest;
import vn.sep490.backend.dto.response.BlogResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.entity.Blog;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.repository.BlogRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.service.BlogService;
import vn.sep490.backend.service.UploadService;

import java.io.IOException;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class BlogServiceImpl implements BlogService {

    private final BlogRepository blogRepository;
    private final UserRepository userRepository;
    private final UploadService uploadService;

    private User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new AccessDeniedException("Chưa xác thực");
        }
        return userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }

    private String validateAndProcessImage(MultipartFile image) {
        if (image == null || image.isEmpty()) {
            return null;
        }

        // Limit size to 5MB (Exception E2)
        if (image.getSize() > 5 * 1024 * 1024) {
            throw new AppException(ErrorCode.BLOG_IMAGE_INVALID);
        }

        // Limit format to JPG, PNG, WEBP (Exception E2)
        String contentType = image.getContentType();
        if (contentType == null || (!contentType.equals("image/jpeg") &&
                                     !contentType.equals("image/png") &&
                                     !contentType.equals("image/webp"))) {
            throw new AppException(ErrorCode.BLOG_IMAGE_INVALID);
        }

        try {
            return uploadService.uploadImage(image);
        } catch (IOException e) {
            log.error("Failed to upload blog thumbnail image", e);
            throw new AppException(ErrorCode.UPLOAD_FAILED);
        }
    }

    private void validateBlogFields(BlogRequest request) {
        boolean isDraft = "DRAFT".equalsIgnoreCase(request.getStatus());
        if (!isDraft) {
            // Title, Category, and Content are mandatory for non-drafts (Exception E1)
            if (request.getTitle() == null || request.getTitle().trim().isEmpty() ||
                request.getCategory() == null || request.getCategory().trim().isEmpty() ||
                request.getContent() == null || request.getContent().trim().isEmpty()) {
                throw new AppException(ErrorCode.BLOG_FIELDS_REQUIRED);
            }
        } else {
            // Draft must have at least a title
            if (request.getTitle() == null || request.getTitle().trim().isEmpty()) {
                throw new AppException(ErrorCode.BLOG_FIELDS_REQUIRED);
            }
        }
    }

    private String sanitizeHtml(String rawHtml) {
        if (rawHtml == null) return null;
        // Clean using jsoup basic safelist (allows standard styling, images, links) to prevent stored XSS
        return Jsoup.clean(rawHtml, Safelist.basicWithImages());
    }

    @Override
    public BlogResponse createBlog(BlogRequest request, MultipartFile image) {
        User currentUser = getCurrentUser();

        validateBlogFields(request);
        String thumbnailUrl = validateAndProcessImage(image);
        if (thumbnailUrl == null) {
            thumbnailUrl = request.getThumbnail();
        }

        String sanitizedContent = sanitizeHtml(request.getContent());

        String status = "PENDING";
        if ("DRAFT".equalsIgnoreCase(request.getStatus())) {
            status = "DRAFT";
        }

        Blog blog = Blog.builder()
                .title(request.getTitle())
                .content(sanitizedContent)
                .category(request.getCategory())
                .thumbnail(thumbnailUrl)
                .authorName(currentUser.getFullName())
                .viewCount(0)
                .status(status)
                .build();

        blog.setIsActive(true);
        return mapToResponse(blogRepository.save(blog));
    }

    @Override
    public BlogResponse updateBlog(Long blogId, BlogRequest request, MultipartFile image) {
        User currentUser = getCurrentUser();
        Blog blog = blogRepository.findById(blogId)
                .orElseThrow(() -> new AppException(ErrorCode.BLOG_NOT_EXISTED));

        if (!blog.getIsActive()) {
            throw new AppException(ErrorCode.BLOG_NOT_EXISTED);
        }

        // Author/Ownership isolation checks (BR-37 & Exception E1 of UC-27)
        boolean isOwnerOrManager = currentUser.getRoles().stream()
                .anyMatch(r -> r.getName().equals("OWNER") || r.getName().equals("MANAGER"));

        if (!isOwnerOrManager) {
            if (blog.getCreatedBy() == null || !blog.getCreatedBy().equals(currentUser.getEmail())) {
                throw new AppException(ErrorCode.BLOG_EDIT_DENIED);
            }
        }

        validateBlogFields(request);
        String thumbnailUrl = validateAndProcessImage(image);
        if (thumbnailUrl != null) {
            blog.setThumbnail(thumbnailUrl);
        } else if (request.getThumbnail() != null) {
            blog.setThumbnail(request.getThumbnail());
        }

        blog.setTitle(request.getTitle());
        blog.setContent(sanitizeHtml(request.getContent()));
        blog.setCategory(request.getCategory());

        // Status Re-approval and Bypass Logic (BR-38 & AF-01 of UC-27)
        if (!isOwnerOrManager) {
            // Sale or Instructor: Force back to PENDING review unless saving as a draft
            if ("DRAFT".equalsIgnoreCase(request.getStatus())) {
                blog.setStatus("DRAFT");
            } else {
                blog.setStatus("PENDING");
            }
        } else {
            // Owner/Manager: Bypass approval option if publishNow is checked
            if (Boolean.TRUE.equals(request.getPublishNow())) {
                blog.setStatus("VISIBLE");
            } else if ("DRAFT".equalsIgnoreCase(request.getStatus())) {
                blog.setStatus("DRAFT");
            } else if ("VISIBLE".equalsIgnoreCase(request.getStatus())) {
                blog.setStatus("VISIBLE");
            } else {
                blog.setStatus("PENDING");
            }
        }

        return mapToResponse(blogRepository.save(blog));
    }

    @Override
    @Transactional(readOnly = true)
    public BlogResponse getBlogById(Long blogId) {
        Blog blog = blogRepository.findById(blogId)
                .orElseThrow(() -> new AppException(ErrorCode.BLOG_NOT_EXISTED));

        if (!blog.getIsActive()) {
            throw new AppException(ErrorCode.BLOG_NOT_EXISTED);
        }

        return mapToResponse(blog);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<BlogResponse> getBlogs(Pageable pageable, String search, String category, String status, Boolean mineOnly) {
        User currentUser = getCurrentUser();

        // Enforce pageable limit
        int size = Math.min(pageable.getPageSize(), 50);
        Sort sortBy = Sort.by(Sort.Direction.DESC, "updatedAt");
        Pageable effectivePageable = PageRequest.of(pageable.getPageNumber(), size, sortBy);

        boolean isOwnerOrManager = currentUser.getRoles().stream()
                .anyMatch(r -> r.getName().equals("OWNER") || r.getName().equals("MANAGER"));

        String creatorEmail = null;
        if (Boolean.TRUE.equals(mineOnly) || (!isOwnerOrManager)) {
            creatorEmail = currentUser.getEmail();
        }

        Page<Blog> page = blogRepository.findBlogsWithFilters(search, category, status, creatorEmail, effectivePageable);
        return createPageResponse(page);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<BlogResponse> getPublicBlogs(Pageable pageable, String search, String category) {
        int size = Math.min(pageable.getPageSize(), 50);
        Sort sortBy = Sort.by(Sort.Direction.DESC, "createdAt");
        Pageable effectivePageable = PageRequest.of(pageable.getPageNumber(), size, sortBy);

        Page<Blog> page = blogRepository.findPublishedBlogs(search, category, effectivePageable);
        return createPageResponse(page);
    }

    @Override
    public BlogResponse getPublicBlogById(Long blogId) {
        Blog blog = blogRepository.findById(blogId)
                .orElseThrow(() -> new AppException(ErrorCode.BLOG_NOT_EXISTED));

        if (!blog.getIsActive() || !"VISIBLE".equals(blog.getStatus())) {
            throw new AppException(ErrorCode.BLOG_NOT_EXISTED);
        }

        // Increment view count
        blog.setViewCount(blog.getViewCount() + 1);
        return mapToResponse(blogRepository.save(blog));
    }

    @Override
    public BlogResponse reviewBlog(Long blogId, String status) {
        User currentUser = getCurrentUser();

        // Reviewer must be OWNER or MANAGER
        boolean isOwnerOrManager = currentUser.getRoles().stream()
                .anyMatch(r -> r.getName().equals("OWNER") || r.getName().equals("MANAGER"));
        if (!isOwnerOrManager) {
            throw new AccessDeniedException("Bạn không có quyền duyệt bài viết");
        }

        Blog blog = blogRepository.findById(blogId)
                .orElseThrow(() -> new AppException(ErrorCode.BLOG_NOT_EXISTED));

        if (!blog.getIsActive()) {
            throw new AppException(ErrorCode.BLOG_NOT_EXISTED);
        }

        if (!"VISIBLE".equalsIgnoreCase(status) && !"HIDDEN".equalsIgnoreCase(status) && !"PENDING".equalsIgnoreCase(status)) {
            throw new IllegalArgumentException("Trạng thái duyệt không hợp lệ");
        }

        blog.setStatus(status.toUpperCase());
        return mapToResponse(blogRepository.save(blog));
    }

    @Override
    public void deleteBlog(Long blogId) {
        User currentUser = getCurrentUser();
        Blog blog = blogRepository.findById(blogId)
                .orElseThrow(() -> new AppException(ErrorCode.BLOG_NOT_EXISTED));

        boolean isOwnerOrManager = currentUser.getRoles().stream()
                .anyMatch(r -> r.getName().equals("OWNER") || r.getName().equals("MANAGER"));

        if (!isOwnerOrManager) {
            if (blog.getCreatedBy() == null || !blog.getCreatedBy().equals(currentUser.getEmail())) {
                throw new AppException(ErrorCode.BLOG_EDIT_DENIED);
            }
        }

        blog.setIsActive(false);
        blogRepository.save(blog);
    }

    private PageResponse<BlogResponse> createPageResponse(Page<Blog> page) {
        PageResponse<BlogResponse> response = new PageResponse<>();
        response.setPageNumber(page.getNumber() + 1);
        response.setPageSize(page.getSize());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setData(page.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList()));
        return response;
    }

    private BlogResponse mapToResponse(Blog blog) {
        return BlogResponse.builder()
                .blogId(blog.getBlogId())
                .title(blog.getTitle())
                .content(blog.getContent())
                .category(blog.getCategory())
                .thumbnail(blog.getThumbnail())
                .authorName(blog.getAuthorName())
                .viewCount(blog.getViewCount())
                .status(blog.getStatus())
                .createdBy(blog.getCreatedBy())
                .createdAt(blog.getCreatedAt())
                .updatedAt(blog.getUpdatedAt())
                .build();
    }
}
