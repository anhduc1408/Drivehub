package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import vn.sep490.backend.dto.request.BlogRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.BlogResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.service.BlogService;

@RestController
@RequestMapping("/api/v1/blogs")
@RequiredArgsConstructor
@Tag(name = "Blogs", description = "Quản lý bài viết truyền thông")
public class BlogController {

    private final BlogService blogService;

    @Operation(summary = "Tạo mới bài viết")
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<BlogResponse> createBlog(
            @RequestPart("data") BlogRequest request,
            @RequestPart(value = "image", required = false) MultipartFile image) {
        return ApiResponse.<BlogResponse>builder()
                .result(blogService.createBlog(request, image))
                .build();
    }

    @Operation(summary = "Cập nhật bài viết")
    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<BlogResponse> updateBlog(
            @PathVariable Long id,
            @RequestPart("data") BlogRequest request,
            @RequestPart(value = "image", required = false) MultipartFile image) {
        return ApiResponse.<BlogResponse>builder()
                .result(blogService.updateBlog(id, request, image))
                .build();
    }

    @Operation(summary = "Lấy chi tiết bài viết (Nội bộ)")
    @GetMapping("/{id}")
    public ApiResponse<BlogResponse> getBlogById(@PathVariable Long id) {
        return ApiResponse.<BlogResponse>builder()
                .result(blogService.getBlogById(id))
                .build();
    }

    @Operation(summary = "Lấy danh sách bài viết (Nội bộ / Quản lý)")
    @GetMapping
    public ApiResponse<PageResponse<BlogResponse>> getBlogs(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Boolean mineOnly) {
        Pageable pageable = PageRequest.of(page - 1, size);
        return ApiResponse.<PageResponse<BlogResponse>>builder()
                .result(blogService.getBlogs(pageable, search, category, status, mineOnly))
                .build();
    }

    @Operation(summary = "Lấy danh sách bài viết hiển thị (Public)")
    @GetMapping("/public")
    public ApiResponse<PageResponse<BlogResponse>> getPublicBlogs(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category) {
        Pageable pageable = PageRequest.of(page - 1, size);
        return ApiResponse.<PageResponse<BlogResponse>>builder()
                .result(blogService.getPublicBlogs(pageable, search, category))
                .build();
    }

    @Operation(summary = "Lấy chi tiết bài viết (Public - tăng viewCount)")
    @GetMapping("/public/{id}")
    public ApiResponse<BlogResponse> getPublicBlogById(@PathVariable Long id) {
        return ApiResponse.<BlogResponse>builder()
                .result(blogService.getPublicBlogById(id))
                .build();
    }

    @Operation(summary = "Duyệt / Ẩn bài viết (Owner / Manager)")
    @PutMapping("/{id}/status")
    public ApiResponse<BlogResponse> reviewBlog(
            @PathVariable Long id,
            @RequestParam String status) {
        return ApiResponse.<BlogResponse>builder()
                .result(blogService.reviewBlog(id, status))
                .build();
    }

    @Operation(summary = "Xóa bài viết (Soft delete)")
    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteBlog(@PathVariable Long id) {
        blogService.deleteBlog(id);
        return ApiResponse.<Void>builder()
                .message("Xóa bài viết thành công")
                .build();
    }
}
