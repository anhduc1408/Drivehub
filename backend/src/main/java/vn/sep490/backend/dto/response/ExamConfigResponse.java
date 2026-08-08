// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\dto\response\ExamConfigResponse.java
package vn.sep490.backend.dto.response;

public record ExamConfigResponse(
    Integer randomQuestions,
    Integer timeLimit,
    Integer passingScore,
    Integer totalQuestions
) {}
