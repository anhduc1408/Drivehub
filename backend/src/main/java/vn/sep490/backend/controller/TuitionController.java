package vn.sep490.backend.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.TuitionResponse;
import vn.sep490.backend.service.TuitionService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import vn.sep490.backend.dto.request.OfflinePaymentRequest;

@RestController
@RequestMapping("/api/v1/tuitions")
@RequiredArgsConstructor
public class TuitionController {

    private final TuitionService tuitionService;

    @GetMapping("/me")
    public ApiResponse<TuitionResponse> getMyTuition() {
        TuitionResponse response = tuitionService.getMyTuition();
        return ApiResponse.<TuitionResponse>builder()
                .code(1000)
                .message("Success")
                .result(response)
                .build();
    }

    @PostMapping("/{planId}/offline-payment")
    public ApiResponse<Void> submitOfflinePayment(@PathVariable Long planId, @RequestBody @Valid OfflinePaymentRequest request) {
        tuitionService.submitOfflinePayment(planId, request);
        return ApiResponse.<Void>builder()
                .code(1000)
                .message("Success")
                .build();
    }
}
