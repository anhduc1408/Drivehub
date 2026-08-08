package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/**
 * DTO cho chốt lớp (UC-11 Lock Class).
 * BR-4: confirmName phải khớp chính xác (case-sensitive) với tên lớp.
 * BR-2: version cho Bulk Optimistic Locking.
 */
public record BatchLockRequest(
    @NotBlank(message = "Chuỗi xác nhận là bắt buộc")
    String confirmName,

    @NotNull(message = "Version là bắt buộc")
    Integer version
) {}
