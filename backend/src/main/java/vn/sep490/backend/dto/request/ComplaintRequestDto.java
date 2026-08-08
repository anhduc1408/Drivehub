package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ComplaintRequestDto(
    @NotBlank(message = "Tiêu đề khiếu nại không được để trống")
    @Size(min = 5, max = 200, message = "Tiêu đề khiếu nại phải từ 5 đến 200 ký tự")
    String title,

    @NotBlank(message = "Nội dung khiếu nại không được để trống")
    @Size(min = 10, max = 2000, message = "Nội dung khiếu nại phải từ 10 đến 2000 ký tự")
    String content,

    String evidenceImage
) {}
