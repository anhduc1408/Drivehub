package vn.sep490.backend.service;

import org.springframework.data.domain.Pageable;
import org.springframework.web.multipart.MultipartFile;
import vn.sep490.backend.dto.request.BlogRequest;
import vn.sep490.backend.dto.response.BlogResponse;
import vn.sep490.backend.dto.response.PageResponse;

public interface BlogService {
    BlogResponse createBlog(BlogRequest request, MultipartFile image);
    BlogResponse updateBlog(Long blogId, BlogRequest request, MultipartFile image);
    BlogResponse getBlogById(Long blogId);
    PageResponse<BlogResponse> getBlogs(Pageable pageable, String search, String category, String status, Boolean mineOnly);
    PageResponse<BlogResponse> getPublicBlogs(Pageable pageable, String search, String category);
    BlogResponse getPublicBlogById(Long blogId);
    BlogResponse reviewBlog(Long blogId, String status);
    void deleteBlog(Long blogId);
}
