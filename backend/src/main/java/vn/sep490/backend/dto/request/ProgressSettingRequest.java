package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProgressSettingRequest(
        @NotBlank(message = "Tên tiến trình không được để trống")
        @Size(max = 100, message = "Tên tiến trình không được vượt quá 100 ký tự")
        String name
) {}
