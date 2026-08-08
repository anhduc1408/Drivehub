package vn.sep490.backend.dto.response;

import lombok.*;
import vn.sep490.backend.enums.Gender;
import vn.sep490.backend.enums.UserStatus;

import java.time.LocalDateTime;
import java.util.Date;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserResponse {
    private int id;
    private String fullName;
    private String phone;
    private String email;
    private String password;
    private String address;
    private Date dob;
    private String avatarUrl;
    private Gender gender;
    private UserStatus status;
    private java.util.Set<RoleResponse> roles;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
