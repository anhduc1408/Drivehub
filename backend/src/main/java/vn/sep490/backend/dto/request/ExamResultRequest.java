// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\dto\request\ExamResultRequest.java
package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public record ExamResultRequest(
    @NotBlank(message = "CATEGORY_REQUIRED")
    String category,

    @NotNull(message = "TOTAL_QUESTIONS_REQUIRED")
    Integer totalQuestions,

    @NotNull(message = "CORRECT_ANSWERS_REQUIRED")
    Integer correctAnswers,

    @NotNull(message = "SCORE_REQUIRED")
    Integer score,

    @NotNull(message = "DURATION_REQUIRED")
    Integer duration,

    @NotNull(message = "IS_PASSED_REQUIRED")
    Boolean isPassed,

    @NotNull(message = "FAILED_BY_CRITICAL_REQUIRED")
    Boolean failedByCritical,

    List<ExamAnswerRequest> answers
) {}
