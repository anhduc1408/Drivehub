package vn.sep490.backend.dto.response;

public record ProgressSettingResponse(
        Long progressSettingId,
        String name,
        boolean isActive
) {}
