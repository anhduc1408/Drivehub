package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ExamLocationRequest(
    @NotBlank(message = "EXAM_LOCATION_NAME_REQUIRED")
    @Size(max = 100, message = "EXAM_LOCATION_NAME_MAX_LENGTH")
    String name,

    @NotBlank(message = "EXAM_LOCATION_ADDRESS_REQUIRED")
    @Size(max = 255, message = "EXAM_LOCATION_ADDRESS_MAX_LENGTH")
    String address,

    @Pattern(
        regexp = "^(https?:\\/\\/)?(www\\.)?(google\\.com\\/maps|maps\\.app\\.goo\\.gl)\\/.*$",
        message = "EXAM_LOCATION_MAP_URL_INVALID"
    )
    String googleMapUrl,

    String image,

    String status
) {}
