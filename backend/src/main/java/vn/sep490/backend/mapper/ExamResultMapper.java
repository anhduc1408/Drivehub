package vn.sep490.backend.mapper;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import vn.sep490.backend.dto.response.ExamAnswerResponse;
import vn.sep490.backend.dto.response.ExamResultResponse;
import vn.sep490.backend.entity.ExamResult;

import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
@Slf4j
public class ExamResultMapper {

    private final ObjectMapper objectMapper;

    public ExamResultResponse toResponse(ExamResult examResult) {
        if (examResult == null) {
            return null;
        }

        return new ExamResultResponse(
            examResult.getExamResultId(),
            examResult.getCategory(),
            examResult.getTotalQuestions(),
            examResult.getCorrectAnswers(),
            examResult.getScore(),
            examResult.getDuration(),
            examResult.getIsPassed(),
            examResult.getFailedByCritical(),
            examResult.getCreatedAt()
        );
    }

    public ExamResultResponse toDetailedResponse(ExamResult examResult) {
        if (examResult == null) {
            return null;
        }

        List<ExamAnswerResponse> answers = Collections.emptyList();
        if (examResult.getAnswersJson() != null && !examResult.getAnswersJson().isEmpty()) {
            try {
                answers = objectMapper.readValue(examResult.getAnswersJson(), new TypeReference<List<ExamAnswerResponse>>() {});
            } catch (Exception e) {
                log.error("Failed to deserialize exam answers JSON", e);
            }
        }

        return new ExamResultResponse(
            examResult.getExamResultId(),
            examResult.getCategory(),
            examResult.getTotalQuestions(),
            examResult.getCorrectAnswers(),
            examResult.getScore(),
            examResult.getDuration(),
            examResult.getIsPassed(),
            examResult.getFailedByCritical(),
            examResult.getCreatedAt(),
            answers
        );
    }

    public List<ExamResultResponse> toResponseList(List<ExamResult> examResults) {
        if (examResults == null) {
            return Collections.emptyList();
        }
        return examResults.stream()
            .map(this::toResponse)
            .collect(Collectors.toList());
    }
}
