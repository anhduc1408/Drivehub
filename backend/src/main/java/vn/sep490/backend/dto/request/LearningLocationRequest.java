// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\dto\request\LearningLocationRequest.java
package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record LearningLocationRequest(
    @NotBlank(message = "AREA_NAME_REQUIRED")
    @Size(max = 100, message = "AREA_NAME_MAX_LENGTH")
    String areaName,

    @NotBlank(message = "YARD_NAME_REQUIRED")
    @Size(max = 100, message = "YARD_NAME_MAX_LENGTH")
    String yardName,

    @Size(max = 255, message = "ADDRESS_MAX_LENGTH")
    String address,

    @Pattern(
        regexp = "^((https?:\\/\\/)?(www\\.)?(google\\.com\\/maps|maps\\.app\\.goo\\.gl)\\/.*|-?\\d+(\\.\\d+)?\\s*,\\s*-?\\d+(\\.\\d+)?)$",
        message = "LEARNING_LOCATION_MAP_URL_INVALID"
    )
    String googleMapUrl,

    String morningShift,

    String afternoonShift
) {}
