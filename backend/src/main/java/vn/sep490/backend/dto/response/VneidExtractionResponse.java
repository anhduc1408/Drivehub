package vn.sep490.backend.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VneidExtractionResponse {
    private String fullName;
    private String dob;
    private String cccdNumber;
    private String address;
}
