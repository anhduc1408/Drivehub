// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\dto\request\SystemSettingRequest.java
package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SystemSettingRequest(
    @NotBlank(message = "SETTING_KEY_REQUIRED")
    @Size(max = 100, message = "SETTING_KEY_TOO_LONG")
    String settingKey,

    @NotBlank(message = "SETTING_VALUE_REQUIRED")
    String settingValue,

    @Size(max = 255, message = "DESCRIPTION_TOO_LONG")
    String description
) {}
