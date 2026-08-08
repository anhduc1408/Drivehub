// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\service\TheoryServiceImpl.java
package vn.sep490.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.ExamAnswerRequest;
import vn.sep490.backend.dto.request.ExamResultRequest;
import vn.sep490.backend.dto.response.ExamConfigResponse;
import vn.sep490.backend.dto.response.ExamResultResponse;
import vn.sep490.backend.entity.ExamResult;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.mapper.ExamResultMapper;
import vn.sep490.backend.repository.ExamResultRepository;
import vn.sep490.backend.repository.SystemSettingRepository;
import vn.sep490.backend.repository.UserRepository;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
@Slf4j
@RequiredArgsConstructor
public class TheoryServiceImpl implements TheoryService {

    private final SystemSettingRepository settingRepository;
    private final UserRepository userRepository;
    private final ExamResultRepository examResultRepository;
    private final ExamResultMapper examResultMapper;
    private final ObjectMapper objectMapper;

    private List<Integer> cachedMotorbikeQuestionIds = new ArrayList<>();

    @PostConstruct
    public void init() {
        loadMotorbikeQuestionIds();
    }

    @Override
    public List<Integer> getMotorbikeQuestionIds() {
        if (cachedMotorbikeQuestionIds.isEmpty()) {
            loadMotorbikeQuestionIds();
        }
        return cachedMotorbikeQuestionIds;
    }

    private synchronized void loadMotorbikeQuestionIds() {
        if (!cachedMotorbikeQuestionIds.isEmpty()) {
            return;
        }

        log.info("Starting to load motorbike question IDs from exam.txt...");
        List<Integer> ids = new ArrayList<>();

        // Try different ways to open the file
        InputStream is = null;

        // 1. Try class loader
        is = getClass().getClassLoader().getResourceAsStream("vn/sep490/backend/constant/exam.txt");
        if (is == null) {
            is = getClass().getResourceAsStream("/vn/sep490/backend/constant/exam.txt");
        }

        if (is != null) {
            log.info("Found exam.txt in classpath resource");
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
                parseReader(reader, ids);
            } catch (IOException e) {
                log.error("Error reading exam.txt from classpath", e);
            }
        } else {
            // 2. Try file system fallback
            String[] possiblePaths = {
                "backend/src/main/java/vn/sep490/backend/constant/exam.txt",
                "src/main/java/vn/sep490/backend/constant/exam.txt",
                "../backend/src/main/java/vn/sep490/backend/constant/exam.txt"
            };

            for (String filePath : possiblePaths) {
                Path path = Paths.get(filePath);
                if (Files.exists(path)) {
                    log.info("Found exam.txt on filesystem path: {}", path.toAbsolutePath());
                    try (BufferedReader reader = Files.newBufferedReader(path, StandardCharsets.UTF_8)) {
                        parseReader(reader, ids);
                        break;
                    } catch (IOException e) {
                        log.error("Error reading exam.txt from filesystem: " + filePath, e);
                    }
                }
            }
        }

        if (ids.isEmpty()) {
            log.warn("Warning: Could not load any motorbike question IDs. Motorbike mode may be empty.");
            this.cachedMotorbikeQuestionIds = Collections.emptyList();
        } else {
            log.info("Successfully loaded {} motorbike question IDs.", ids.size());
            this.cachedMotorbikeQuestionIds = Collections.unmodifiableList(ids);
        }
    }

    private void parseReader(BufferedReader reader, List<Integer> ids) throws IOException {
        String line;
        while ((line = reader.readLine()) != null) {
            line = line.trim();
            if (line.isEmpty()) {
                continue;
            }

            // Remove square brackets
            if (line.startsWith("[") && line.endsWith("]")) {
                line = line.substring(1, line.length() - 1);
            }

            String[] tokens = line.split(",");
            for (String token : tokens) {
                token = token.trim();
                if (!token.isEmpty()) {
                    try {
                        ids.add(Integer.parseInt(token));
                    } catch (NumberFormatException e) {
                        log.error("Failed to parse token '{}' as integer", token, e);
                    }
                }
            }
        }
    }

    @Override
    @Transactional(readOnly = true)
    public ExamConfigResponse getExamConfig(String category) {
        String settingKey;
        String upper = category.toUpperCase().trim();
        if (upper.equals("A1")) {
            settingKey = "EXAM_CONFIG_A1";
        } else if (upper.equals("A") || upper.equals("A2")) {
            settingKey = "EXAM_CONFIG_A";
        } else if (upper.equals("B1")) {
            settingKey = "EXAM_CONFIG_B_AUTO";
        } else if (upper.equals("B2")) {
            settingKey = "EXAM_CONFIG_B_MANUAL";
        } else if (upper.startsWith("EXAM_CONFIG_")) {
            settingKey = upper;
        } else {
            settingKey = "EXAM_CONFIG_COURSE_" + upper;
        }

        return settingRepository.findBySettingKey(settingKey)
                .map(setting -> {
                    try {
                        return objectMapper.readValue(setting.getSettingValue(), ExamConfigResponse.class);
                    } catch (Exception e) {
                        log.error("Failed to parse exam config JSON for key: {}", settingKey, e);
                        return getFallbackConfig(upper);
                    }
                })
                .orElseGet(() -> getFallbackConfig(upper));
    }

    private ExamConfigResponse getFallbackConfig(String category) {
        if (category.equals("A1") || category.equals("A2") || category.equals("A")) {
            return new ExamConfigResponse(25, 19, 21, 25);
        } else if (category.equals("B1")) {
            return new ExamConfigResponse(30, 20, 27, 30);
        } else {
            return new ExamConfigResponse(35, 22, 32, 35);
        }
    }

    @Override
    @Transactional
    public ExamResultResponse submitExamResult(ExamResultRequest request, String email) {
        User learner = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        ExamResult examResult = ExamResult.builder()
                .learner(learner)
                .category(request.category())
                .totalQuestions(request.totalQuestions())
                .correctAnswers(request.correctAnswers())
                .score(request.score())
                .duration(request.duration())
                .isPassed(request.isPassed())
                .failedByCritical(request.failedByCritical())
                .build();

        if (request.answers() != null) {
            try {
                examResult.setAnswersJson(objectMapper.writeValueAsString(request.answers()));
            } catch (Exception e) {
                log.error("Failed to serialize exam answers to JSON string", e);
            }
        }

        ExamResult saved = examResultRepository.save(examResult);
        return examResultMapper.toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ExamResultResponse> getExamHistory(String email) {
        User learner = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        List<ExamResult> results = examResultRepository.findByLearner_UserIdOrderByCreatedAtDesc(learner.getUserId());
        return examResultMapper.toResponseList(results);
    }

    @Override
    @Transactional(readOnly = true)
    public ExamResultResponse getExamResult(Long examResultId, String email) {
        User learner = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        ExamResult result = examResultRepository.findById(examResultId)
                .orElseThrow(() -> new AppException(ErrorCode.INVALID_REQUEST));

        if (result.getLearner().getUserId() != learner.getUserId()) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }

        return examResultMapper.toDetailedResponse(result);
    }
}
