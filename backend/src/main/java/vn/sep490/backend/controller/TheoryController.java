package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.ExamResultRequest;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.ExamConfigResponse;
import vn.sep490.backend.dto.response.ExamResultResponse;
import vn.sep490.backend.service.TheoryService;

import java.util.List;

@RestController
@RequestMapping("/api/v1/theory")
@RequiredArgsConstructor
@Tag(name = "Theory Study API", description = "APIs for theory learning and exams")
@PreAuthorize("isAuthenticated()")
public class TheoryController {

    private final TheoryService theoryService;

    @Operation(summary = "Lấy danh sách các ID/Index câu hỏi dùng cho thi xe máy")
    @GetMapping("/motorbike-question-ids")
    public ApiResponse<List<Integer>> getMotorbikeQuestionIds() {
        return ApiResponse.<List<Integer>>builder()
                .result(theoryService.getMotorbikeQuestionIds())
                .build();
    }

    @Operation(summary = "Lấy cấu hình đề thi lý thuyết theo hạng bằng")
    @GetMapping("/exam-config/{category}")
    public ApiResponse<ExamConfigResponse> getExamConfig(@PathVariable String category) {
        return ApiResponse.<ExamConfigResponse>builder()
                .result(theoryService.getExamConfig(category))
                .build();
    }

    @Operation(summary = "Nộp kết quả thi thử lý thuyết")
    @PostMapping("/exam-results")
    public ApiResponse<ExamResultResponse> submitExamResult(@RequestBody @Valid ExamResultRequest request) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return ApiResponse.<ExamResultResponse>builder()
                .result(theoryService.submitExamResult(request, authentication.getName()))
                .build();
    }

    @Operation(summary = "Lấy lịch sử thi thử lý thuyết của học viên")
    @GetMapping("/exam-results/history")
    public ApiResponse<List<ExamResultResponse>> getExamHistory() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return ApiResponse.<List<ExamResultResponse>>builder()
                .result(theoryService.getExamHistory(authentication.getName()))
                .build();
    }

    @Operation(summary = "Lấy chi tiết một bài thi thử lý thuyết")
    @GetMapping("/exam-results/{id}")
    public ApiResponse<ExamResultResponse> getExamResult(@PathVariable Long id) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return ApiResponse.<ExamResultResponse>builder()
                .result(theoryService.getExamResult(id, authentication.getName()))
                .build();
    }
}
