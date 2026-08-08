package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import vn.sep490.backend.enums.PaymentMethod;

import java.util.List;

public record CourseEnrollRequest(
    @NotNull(message = "ID khóa học không được để trống")
    Long courseId,

    @Email(message = "Email không đúng định dạng")
    String email,

    @Pattern(regexp = "^(0|\\+84)(\\s|\\.)?((3[2-9])|(5[689])|(7[06-9])|(8[1-689])|(9[0-46-9]))(\\d)(\\s|\\.)?(\\d{3})(\\s|\\.)?(\\d{3})$", message = "Số điện thoại không hợp lệ")
    String phone,

    @Pattern(regexp = "^[a-zA-ZÀ-ỹ0-9\\s]{2,}$", message = "Họ và tên không hợp lệ (không chứa kí tự đặc biệt)")
    String fullName,

    @Pattern(regexp = "^\\d{6}$", message = "Mã xác thực phải gồm 6 chữ số")
    String otp,

    @NotEmpty(message = "Vui lòng chọn ít nhất một kỳ thanh toán")
    List<Long> installmentIds,

    @Email(message = "Email người giới thiệu không hợp lệ")
    String referralEmail,

    @NotNull(message = "Vui lòng chọn phương thức thanh toán")
    PaymentMethod paymentMethod
) {}
