package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record ProfileApproveRequest(
    @NotNull(message = "Version is required for optimistic locking") 
    Integer version,
    
    @NotBlank(message = "Temporary image URL is required") 
    String tempImageUrl,

    @NotBlank(message = "Họ và tên không được để trống")
    String fullName,

    @NotBlank(message = "Ngày sinh không được để trống")
    String dob,

    @NotBlank(message = "Nơi thường trú không được để trống")
    String address,

    @NotBlank(message = "Số CCCD không được để trống")
    @jakarta.validation.constraints.Pattern(regexp = "^\\d{12}$", message = "Số CCCD phải bao gồm 12 chữ số")
    String cccdNumber
) {}

