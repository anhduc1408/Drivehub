package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.UserNotification;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserNotificationRepository extends JpaRepository<UserNotification, Long> {
    @Query(value = "SELECT un FROM UserNotification un JOIN FETCH un.campaign WHERE un.user.userId = :userId ORDER BY un.createdAt DESC",
           countQuery = "SELECT count(un) FROM UserNotification un WHERE un.user.userId = :userId")
    Page<UserNotification> findByUser_UserIdOrderByCreatedAtDesc(@Param("userId") int userId, Pageable pageable);

    /**
     * Lấy thông báo theo role context:
     * - targetType = ALL              → hiện với mọi role
     * - targetType = ROLE, targetValue = :viewRole → chỉ hiện khi đang ở portal role đó
     * - targetType = INDIVIDUAL       → luôn hiện (gửi đích danh)
     * - targetType khác (BATCH/COURSE)→ luôn hiện
     */
    @Query(value = """
            SELECT un FROM UserNotification un JOIN FETCH un.campaign c
            WHERE un.user.userId = :userId
              AND (
                c.targetType = vn.sep490.backend.enums.TargetType.ALL
                OR c.targetType = vn.sep490.backend.enums.TargetType.INDIVIDUAL
                OR (c.targetType = vn.sep490.backend.enums.TargetType.ROLE AND UPPER(c.targetValue) = UPPER(:viewRole))
                OR (c.targetType != vn.sep490.backend.enums.TargetType.ALL
                    AND c.targetType != vn.sep490.backend.enums.TargetType.INDIVIDUAL
                    AND c.targetType != vn.sep490.backend.enums.TargetType.ROLE)
              )
            ORDER BY un.createdAt DESC
            """,
           countQuery = """
            SELECT count(un) FROM UserNotification un JOIN un.campaign c
            WHERE un.user.userId = :userId
              AND (
                c.targetType = vn.sep490.backend.enums.TargetType.ALL
                OR c.targetType = vn.sep490.backend.enums.TargetType.INDIVIDUAL
                OR (c.targetType = vn.sep490.backend.enums.TargetType.ROLE AND UPPER(c.targetValue) = UPPER(:viewRole))
                OR (c.targetType != vn.sep490.backend.enums.TargetType.ALL
                    AND c.targetType != vn.sep490.backend.enums.TargetType.INDIVIDUAL
                    AND c.targetType != vn.sep490.backend.enums.TargetType.ROLE)
              )
            """)
    Page<UserNotification> findByUserIdWithRoleFilter(@Param("userId") int userId,
                                                      @Param("viewRole") String viewRole,
                                                      Pageable pageable);

    /**
     * Đếm thông báo chưa đọc theo role context
     */
    @Query("""
            SELECT count(un) FROM UserNotification un JOIN un.campaign c
            WHERE un.user.userId = :userId AND un.isRead = false
              AND (
                c.targetType = vn.sep490.backend.enums.TargetType.ALL
                OR c.targetType = vn.sep490.backend.enums.TargetType.INDIVIDUAL
                OR (c.targetType = vn.sep490.backend.enums.TargetType.ROLE AND UPPER(c.targetValue) = UPPER(:viewRole))
                OR (c.targetType != vn.sep490.backend.enums.TargetType.ALL
                    AND c.targetType != vn.sep490.backend.enums.TargetType.INDIVIDUAL
                    AND c.targetType != vn.sep490.backend.enums.TargetType.ROLE)
              )
            """)
    long countUnreadByUserIdWithRoleFilter(@Param("userId") int userId, @Param("viewRole") String viewRole);

    Optional<UserNotification> findByUserNotificationIdAndUser_UserId(Long notificationId, int userId);
    long countByUser_UserIdAndIsReadFalse(int userId);

    @Modifying
    @Query("UPDATE UserNotification un SET un.isRead = true WHERE un.userNotificationId = :notificationId AND un.user.userId = :userId")
    int markAsReadByIdAndUserId(@Param("notificationId") Long notificationId, @Param("userId") int userId);
}
