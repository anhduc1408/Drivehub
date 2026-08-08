package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

/**
 * DTO cho tạo mới / cập nhật lớp học.
 * Validation theo BR-1 → BR-10 trong Use Case.
 */
public record BatchRequest(
    @NotBlank(message = "Tên lớp không được để trống")
    @Size(max = 255, message = "Tên lớp không được vượt quá 255 ký tự")
    String name,

    Long courseId,

    Long examLocationId,

    @Min(value = 1, message = "Sĩ số phải lớn hơn 0")
    Integer capacity,

    LocalDate startDate,

    LocalDate endDate,

    String note,

    /** DRAFTING hoặc PENDING_APPROVAL */
    String status,

    /** Optimistic locking — required khi update */
    Long version
) {}
