// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\dto\request\ExamAnswerRequest.java
package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotNull;

public record ExamAnswerRequest(
    @NotNull(message = "QUESTION_ID_REQUIRED")
    Integer questionId,
    String selectedAnswer
) {}
