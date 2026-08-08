package vn.sep490.backend.dto.response;

public record LearnerProgressResultResponse(
        String avatarUrl,
        String cccd,
        String fullName,
        String phone,
        String courseName,
        boolean isSuccess,
        String reason
) {}
