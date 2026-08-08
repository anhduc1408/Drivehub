package vn.sep490.backend.service;

import vn.sep490.backend.dto.request.ExamResultRequest;
import vn.sep490.backend.dto.response.ExamConfigResponse;
import vn.sep490.backend.dto.response.ExamResultResponse;

import java.util.List;

public interface TheoryService {
    List<Integer> getMotorbikeQuestionIds();
    ExamConfigResponse getExamConfig(String category);
    ExamResultResponse submitExamResult(ExamResultRequest request, String email);
    List<ExamResultResponse> getExamHistory(String email);
    ExamResultResponse getExamResult(Long examResultId, String email);
}
