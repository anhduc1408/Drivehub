package vn.sep490.backend.service;

import org.springframework.data.domain.Pageable;
import vn.sep490.backend.dto.request.NotificationRequest;
import vn.sep490.backend.dto.response.*;

import java.util.List;

public interface NotificationService {

    /**
     * Tạo và gửi thông báo (chỉ MANAGER)
     */
    NotificationCampaignResponse send(NotificationRequest request);

    /**
     * Lấy danh sách thông báo của user hiện tại, lọc theo role context đang dùng
     * @param viewRole role portal đang xem (SALE, INSTRUCTOR, MANAGER...), null = lấy tất cả
     */
    PageResponse<UserNotificationResponse> getMyNotifications(Pageable pageable, String viewRole);

    /**
     * Đánh dấu thông báo là đã đọc
     */
    void markAsRead(Long notificationId);

    /**
     * Đếm số thông báo chưa đọc của user hiện tại, lọc theo role context
     * @param viewRole role portal đang xem, null = đếm tất cả
     */
    long countUnread(String viewRole);

    /**
     * Lấy lịch sử các campaign thông báo (chỉ MANAGER)
     */
    PageResponse<NotificationCampaignResponse> getCampaigns(Pageable pageable);

    // ─── Lookup APIs ────────────────────────────────────────────

    /**
     * Tìm user theo email hoặc tên (cho gửi thông báo cá nhân)
     */
    List<UserLookupResponse> searchUsers(String keyword);

    /**
     * Lấy danh sách role (trừ USER, GUEST)
     */
    List<RoleLookupResponse> getRoles();

    /**
     * Lấy danh sách course đang PUBLISHED
     */
    List<CourseLookupResponse> getCourses();

    /**
     * Lấy danh sách batch theo courseId (hoặc tất cả nếu courseId = null)
     */
    List<BatchLookupResponse> getBatches(Long courseId);
}

