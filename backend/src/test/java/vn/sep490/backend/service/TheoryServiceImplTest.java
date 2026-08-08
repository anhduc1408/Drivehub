// c:\Code\DoAn\backend\src\test\java\vn\sep490\backend\service\TheoryServiceImplTest.java
package vn.sep490.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.sep490.backend.dto.request.ExamResultRequest;
import vn.sep490.backend.dto.response.ExamConfigResponse;
import vn.sep490.backend.dto.response.ExamResultResponse;
import vn.sep490.backend.entity.ExamResult;
import vn.sep490.backend.entity.SystemSetting;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.ExamResultMapper;
import vn.sep490.backend.repository.ExamResultRepository;
import vn.sep490.backend.repository.SystemSettingRepository;
import vn.sep490.backend.repository.UserRepository;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class TheoryServiceImplTest {

    @Mock
    private SystemSettingRepository settingRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ExamResultRepository examResultRepository;

    @Mock
    private ExamResultMapper examResultMapper;

    @Mock
    private ObjectMapper objectMapper;

    @InjectMocks
    private TheoryServiceImpl theoryService;

    private User learner;
    private ExamResult examResult;
    private ExamResultResponse examResultResponse;
    private ExamResultRequest examResultRequest;

    @BeforeEach
    void setUp() {
        learner = User.builder()
                .userId(1)
                .email("learner@gmail.com")
                .fullName("Learner Test")
                .build();

        examResult = ExamResult.builder()
                .examResultId(10L)
                .learner(learner)
                .category("A1")
                .totalQuestions(25)
                .correctAnswers(22)
                .score(22)
                .duration(600)
                .isPassed(true)
                .failedByCritical(false)
                .build();

        examResultResponse = new ExamResultResponse(
                10L, "A1", 25, 22, 22, 600, true, false, LocalDateTime.now()
        );

        examResultRequest = new ExamResultRequest(
                "A1", 25, 22, 22, 600, true, false, Collections.emptyList()
        );
    }

    @Test
    void getExamConfig_Success_FromSettings() throws Exception {
        String jsonConfig = "{\"randomQuestions\":25,\"timeLimit\":19,\"passingScore\":21,\"totalQuestions\":25}";
        SystemSetting setting = SystemSetting.builder()
                .settingKey("EXAM_CONFIG_A1")
                .settingValue(jsonConfig)
                .build();
        ExamConfigResponse expectedResponse = new ExamConfigResponse(25, 19, 21, 25);

        when(settingRepository.findBySettingKey("EXAM_CONFIG_A1")).thenReturn(Optional.of(setting));
        when(objectMapper.readValue(jsonConfig, ExamConfigResponse.class)).thenReturn(expectedResponse);

        ExamConfigResponse result = theoryService.getExamConfig("A1");

        assertNotNull(result);
        assertEquals(25, result.randomQuestions());
        assertEquals(19, result.timeLimit());
        assertEquals(21, result.passingScore());
        assertEquals(25, result.totalQuestions());
        verify(settingRepository, times(1)).findBySettingKey("EXAM_CONFIG_A1");
    }

    @Test
    void getExamConfig_Fallback_SettingNotFound() {
        when(settingRepository.findBySettingKey("EXAM_CONFIG_A1")).thenReturn(Optional.empty());

        ExamConfigResponse result = theoryService.getExamConfig("A1");

        assertNotNull(result);
        assertEquals(25, result.randomQuestions());
        assertEquals(19, result.timeLimit());
        assertEquals(21, result.passingScore());
        assertEquals(25, result.totalQuestions());
    }

    @Test
    void submitExamResult_Success() {
        when(userRepository.findByEmail("learner@gmail.com")).thenReturn(Optional.of(learner));
        when(examResultRepository.save(any(ExamResult.class))).thenReturn(examResult);
        when(examResultMapper.toResponse(any(ExamResult.class))).thenReturn(examResultResponse);

        ExamResultResponse result = theoryService.submitExamResult(examResultRequest, "learner@gmail.com");

        assertNotNull(result);
        assertEquals("A1", result.category());
        assertEquals(22, result.correctAnswers());
        assertTrue(result.isPassed());
        verify(examResultRepository, times(1)).save(any(ExamResult.class));
    }

    @Test
    void submitExamResult_UserNotFound() {
        when(userRepository.findByEmail("unknown@gmail.com")).thenReturn(Optional.empty());

        AppException ex = assertThrows(AppException.class, () -> 
            theoryService.submitExamResult(examResultRequest, "unknown@gmail.com")
        );

        assertEquals(ErrorCode.USER_NOT_EXISTED, ex.getErrorCode());
        verify(examResultRepository, never()).save(any(ExamResult.class));
    }

    @Test
    void getExamHistory_Success() {
        when(userRepository.findByEmail("learner@gmail.com")).thenReturn(Optional.of(learner));
        when(examResultRepository.findByLearner_UserIdOrderByCreatedAtDesc(1)).thenReturn(Collections.singletonList(examResult));
        when(examResultMapper.toResponseList(any())).thenReturn(Collections.singletonList(examResultResponse));

        List<ExamResultResponse> history = theoryService.getExamHistory("learner@gmail.com");

        assertNotNull(history);
        assertEquals(1, history.size());
        assertEquals(10L, history.get(0).examResultId());
        verify(examResultRepository, times(1)).findByLearner_UserIdOrderByCreatedAtDesc(1);
    }

    @Test
    void getExamResult_Success() {
        when(userRepository.findByEmail("learner@gmail.com")).thenReturn(Optional.of(learner));
        when(examResultRepository.findById(10L)).thenReturn(Optional.of(examResult));
        when(examResultMapper.toDetailedResponse(examResult)).thenReturn(examResultResponse);

        ExamResultResponse result = theoryService.getExamResult(10L, "learner@gmail.com");

        assertNotNull(result);
        assertEquals(10L, result.examResultId());
        verify(examResultRepository, times(1)).findById(10L);
    }
}
