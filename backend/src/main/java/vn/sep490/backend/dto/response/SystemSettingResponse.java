// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\dto\response\SystemSettingResponse.java
package vn.sep490.backend.dto.response;

public record SystemSettingResponse(
    String settingKey,
    String settingValue,
    String description
) {}
