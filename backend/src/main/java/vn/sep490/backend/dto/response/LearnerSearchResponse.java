// c:/Code/DoAn/backend/src/main/java/vn/sep490/backend/dto/response/LearnerSearchResponse.java
package vn.sep490.backend.dto.response;

public record LearnerSearchResponse(
    Integer userId,
    String fullName,
    String email,
    String phone,
    String avatarUrl,
    Long registrationId,
    Long courseId,
    String courseName
) {}
