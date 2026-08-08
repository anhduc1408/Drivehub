// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\dto\response\ExamResultResponse.java
package vn.sep490.backend.dto.response;

import java.time.LocalDateTime;
import java.util.List;

public record ExamResultResponse(
    Long examResultId,
    String category,
    Integer totalQuestions,
    Integer correctAnswers,
    Integer score,
    Integer duration,
    Boolean isPassed,
    Boolean failedByCritical,
    LocalDateTime createdAt,
    List<ExamAnswerResponse> answers
) {
    public ExamResultResponse(Long examResultId, String category, Integer totalQuestions, Integer correctAnswers, Integer score, Integer duration, Boolean isPassed, Boolean failedByCritical, LocalDateTime createdAt) {
        this(examResultId, category, totalQuestions, correctAnswers, score, duration, isPassed, failedByCritical, createdAt, java.util.Collections.emptyList());
    }
}
