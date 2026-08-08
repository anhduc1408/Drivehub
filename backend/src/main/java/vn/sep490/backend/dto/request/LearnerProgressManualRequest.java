package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public record LearnerProgressManualRequest(
        @NotNull(message = "Loại tiến độ học không được để trống")
        Long progressSettingId,

        @NotEmpty(message = "Danh sách hạng học không được để trống")
        List<Long> courseIds,

        @NotEmpty(message = "Danh sách CCCD không được để trống")
        List<String> cccdList
) {}
