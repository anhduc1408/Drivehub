package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.FaqAnswerRequest;
import vn.sep490.backend.dto.request.FaqRequest;
import vn.sep490.backend.dto.request.FaqReviewRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.FaqResponse;
import vn.sep490.backend.dto.response.PageResponse;
import vn.sep490.backend.service.FaqService;

@RestController
@RequestMapping("/api/v1/faqs")
@RequiredArgsConstructor
@Tag(name = "FAQs")
public class FaqController {

    private final FaqService faqService;

    @Operation(summary = "Tạo mới FAQ")
    @PostMapping
    public ApiResponse<FaqResponse> create(@RequestBody FaqRequest request) {
        return ApiResponse.<FaqResponse>builder()
                .result(faqService.create(request))
                .build();
    }

    @Operation(summary = "Lấy tất cả FAQ (Public) - sắp xếp viewCount giảm dần")
    @GetMapping
    public ApiResponse<PageResponse<FaqResponse>> getAllPublished(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {

        Pageable pageable = PageRequest.of(page - 1, size, Sort.by(Sort.Direction.DESC, "viewCount"));
        return ApiResponse.<PageResponse<FaqResponse>>builder()
                .result(faqService.getAllPublished(pageable))
                .build();
    }

    @Operation(summary = "Lấy tất cả FAQ (Nội bộ)")
    @GetMapping("/all")
    public ApiResponse<PageResponse<FaqResponse>> getAll(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {

        Pageable pageable = PageRequest.of(page - 1, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ApiResponse.<PageResponse<FaqResponse>>builder()
                .result(faqService.getAll(pageable))
                .build();
    }

    @Operation(summary = "Lấy chi tiết FAQ (Tăng viewCount)")
    @GetMapping("/{id}")
    public ApiResponse<FaqResponse> getById(@PathVariable Long id) {
        return ApiResponse.<FaqResponse>builder()
                .result(faqService.getById(id))
                .build();
    }

    @Operation(summary = "Sale duyệt FAQ")
    @PutMapping("/{id}/review")
    public ApiResponse<FaqResponse> reviewFaq(@PathVariable Long id, @RequestBody FaqReviewRequest request) {
        return ApiResponse.<FaqResponse>builder()
                .result(faqService.reviewFaq(id, request))
                .build();
    }

    @Operation(summary = "Manager trả lời FAQ")
    @PutMapping("/{id}/answer")
    public ApiResponse<FaqResponse> answerFaq(@PathVariable Long id, @RequestBody FaqAnswerRequest request) {
        return ApiResponse.<FaqResponse>builder()
                .result(faqService.answerFaq(id, request))
                .build();
    }

    @Operation(summary = "Xóa mềm FAQ (Yêu cầu OWNER)")
    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        faqService.delete(id);
        return ApiResponse.<Void>builder()
                .message("Xóa bài viết FAQ thành công")
                .build();
    }
}
