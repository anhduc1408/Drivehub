package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;
import vn.sep490.backend.enums.NotificationChannel;
import vn.sep490.backend.enums.TargetType;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class NotificationRequest {

    @NotBlank(message = "Tiêu đề không được để trống")
    @Size(max = 255, message = "Tiêu đề không được vượt quá 255 ký tự")
    private String title;

    @NotBlank(message = "Nội dung không được để trống")
    @Size(max = 2000, message = "Nội dung thông báo không được vượt quá 2000 ký tự")
    private String content;

    @NotNull(message = "Kênh thông báo không được để trống")
    private NotificationChannel channel;

    @NotNull(message = "Đối tượng nhận không được để trống")
    private TargetType targetType;

    /**
     * Giá trị đích:
     * - ALL: để null hoặc bỏ qua
     * - ROLE: tên role (vd: "LEARNER", "INSTRUCTOR")
     * - BATCH: ID của batch (vd: "10")
     * - INDIVIDUAL: userId (vd: "5")
     */
    private String targetValue;
}
