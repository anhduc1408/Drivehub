package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.Pattern;
import lombok.*;
import vn.sep490.backend.enums.Gender;

import java.util.Date;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class UserUpdateRequest {
    private String fullName;

    @Pattern(regexp = "^(0[3|5|7|8|9])+([0-9]{8})$", message = "INVALID_PHONE")
    private String phone;

    @Pattern(regexp = "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$", message = "INVALID_EMAIL")
    private String email;

    @Pattern(regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$", message = "INVALID_PASSWORD")
    private String password;

    private String address;
    private java.math.BigDecimal latitude;
    private java.math.BigDecimal longitude;
    private Date dob;
    private String avatarUrl;
    private Gender gender;
}
