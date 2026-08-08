package vn.sep490.backend.dto.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties(ignoreUnknown = true)
public class GoogleTokenPayload {
    private String iss;
    private String sub;
    private String email;
    private String email_verified;
    private String name;
    private String picture;
    private String aud;
    private String exp;
}
