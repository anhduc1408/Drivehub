package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.request.NotificationRequest;
import vn.sep490.backend.dto.response.*;
import vn.sep490.backend.service.NotificationService;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Notification API", description = "Quản lý thông báo")
public class NotificationController {

    NotificationService notificationService;

    @Operation(summary = "Tạo và gửi thông báo mới (Yêu cầu MANAGER/OWNER)")
    @PostMapping("/send")
    public ApiResponse<NotificationCampaignResponse> sendNotification(@RequestBody @Valid NotificationRequest request) {
        return ApiResponse.<NotificationCampaignResponse>builder()
                .result(notificationService.send(request))
                .build();
    }

    @Operation(summary = "Lấy lịch sử thông báo đã gửi (Yêu cầu MANAGER/OWNER)")
    @GetMapping("/campaigns")
    public ApiResponse<PageResponse<NotificationCampaignResponse>> getCampaigns(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page - 1, size);
        return ApiResponse.<PageResponse<NotificationCampaignResponse>>builder()
                .result(notificationService.getCampaigns(pageable))
                .build();
    }

    @Operation(summary = "Lấy danh sách thông báo của tôi, lọc theo role portal đang dùng")
    @GetMapping("/me")
    public ApiResponse<PageResponse<UserNotificationResponse>> getMyNotifications(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String viewRole) {
        Pageable pageable = PageRequest.of(page - 1, size);
        return ApiResponse.<PageResponse<UserNotificationResponse>>builder()
                .result(notificationService.getMyNotifications(pageable, viewRole))
                .build();
    }

    @Operation(summary = "Đánh dấu thông báo là đã đọc")
    @PutMapping("/{id}/read")
    public ApiResponse<Void> markAsRead(@PathVariable Long id) {
        notificationService.markAsRead(id);
        return ApiResponse.<Void>builder()
                .message("Đã đánh dấu đọc thông báo")
                .build();
    }

    @Operation(summary = "Lấy số lượng thông báo chưa đọc, lọc theo role portal đang dùng")
    @GetMapping("/unread-count")
    public ApiResponse<Map<String, Long>> getUnreadCount(
            @RequestParam(required = false) String viewRole) {
        return ApiResponse.<Map<String, Long>>builder()
                .result(Map.of("unreadCount", notificationService.countUnread(viewRole)))
                .build();
    }

    // ─── Lookup APIs cho form gửi thông báo ─────────────────────

    @Operation(summary = "Tìm kiếm user theo email hoặc tên (MANAGER/OWNER)")
    @GetMapping("/lookup/users")
    public ApiResponse<List<UserLookupResponse>> searchUsers(@RequestParam String search) {
        return ApiResponse.<List<UserLookupResponse>>builder()
                .result(notificationService.searchUsers(search))
                .build();
    }

    @Operation(summary = "Lấy danh sách role (trừ USER, GUEST) (MANAGER/OWNER)")
    @GetMapping("/lookup/roles")
    public ApiResponse<List<RoleLookupResponse>> getRoles() {
        return ApiResponse.<List<RoleLookupResponse>>builder()
                .result(notificationService.getRoles())
                .build();
    }

    @Operation(summary = "Lấy danh sách course đang PUBLISHED (MANAGER/OWNER)")
    @GetMapping("/lookup/courses")
    public ApiResponse<List<CourseLookupResponse>> getCourses() {
        return ApiResponse.<List<CourseLookupResponse>>builder()
                .result(notificationService.getCourses())
                .build();
    }

    @Operation(summary = "Lấy danh sách batch (MANAGER/OWNER)")
    @GetMapping("/lookup/batches")
    public ApiResponse<List<BatchLookupResponse>> getBatches(
            @RequestParam(required = false) Long courseId) {
        return ApiResponse.<List<BatchLookupResponse>>builder()
                .result(notificationService.getBatches(courseId))
                .build();
    }
}
