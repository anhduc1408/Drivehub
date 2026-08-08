// c:/Code/DoAn/backend/src/main/java/vn/sep490/backend/dto/request/DatCompletionRequestDto.java
package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotNull;

public record DatCompletionRequestDto(
    @NotNull(message = "ID học viên không được để trống")
    Integer learnerId,
    @NotNull(message = "ID đăng ký học không được để trống")
    Long registrationId,
    String note
) {}
