package vn.sep490.backend.exception;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import vn.sep490.backend.dto.response.ApiResponse;

import java.util.Map;

@ControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    @ExceptionHandler(value = RuntimeException.class)
    ResponseEntity<ApiResponse> handlingRuntimeException(RuntimeException exception) {
        log.error("[500→400] Uncategorized exception [{}]: {}", exception.getClass().getName(), exception.getMessage(), exception);
        try {
            java.io.StringWriter sw = new java.io.StringWriter();
            exception.printStackTrace(new java.io.PrintWriter(sw));
            java.nio.file.Files.write(java.nio.file.Paths.get("GLOBAL_ERROR_LOG.txt"), sw.toString().getBytes(), java.nio.file.StandardOpenOption.CREATE, java.nio.file.StandardOpenOption.APPEND);
        } catch (Exception ignored) {}
        ApiResponse apiResponse = new ApiResponse();

        apiResponse.setCode(ErrorCode.UNCATEGORIZED_EXCEPTION.getCode());
        apiResponse.setMessage(ErrorCode.UNCATEGORIZED_EXCEPTION.getMessage());

        return ResponseEntity.badRequest().body(apiResponse);
    }

    @ExceptionHandler(value = AppException.class)
    ResponseEntity<ApiResponse> handlingAppException(AppException exception) {
        log.error("AppException: ", exception);
        ErrorCode errorCode = exception.getErrorCode();
        ApiResponse apiResponse = new ApiResponse();

        apiResponse.setCode(errorCode.getCode());
        apiResponse.setMessage(errorCode.getMessage());

        return ResponseEntity.status(errorCode.getStatusCode()).body(apiResponse);
    }

    @ExceptionHandler(value = AccessDeniedException.class)
    ResponseEntity<ApiResponse> handlingAccessDeniedException(AccessDeniedException exception) {
        ErrorCode errorCode = ErrorCode.UNAUTHORIZED;

        return ResponseEntity.status(errorCode.getStatusCode())
                .body(ApiResponse.builder()
                        .code(errorCode.getCode())
                        .message(errorCode.getMessage())
                        .build());
    }

    @ExceptionHandler(value = org.springframework.web.bind.MethodArgumentNotValidException.class)
    ResponseEntity<ApiResponse> handlingValidation(
            org.springframework.web.bind.MethodArgumentNotValidException exception) {
        String enumKey = exception.getFieldError().getDefaultMessage();

        ErrorCode errorCode = ErrorCode.INVALID_KEY;
        String customMessage = enumKey;
        try {
            errorCode = ErrorCode.valueOf(enumKey);
            customMessage = errorCode.getMessage();
        } catch (IllegalArgumentException e) {
            // keep default INVALID_KEY code, but use the original string message
        }

        ApiResponse apiResponse = new ApiResponse();
        apiResponse.setCode(errorCode.getCode());
        apiResponse.setMessage(customMessage);

        return ResponseEntity.badRequest().body(apiResponse);
    }

    @ExceptionHandler(value = org.springframework.dao.DataIntegrityViolationException.class)
    ResponseEntity<ApiResponse> handlingDataIntegrityViolation(
            org.springframework.dao.DataIntegrityViolationException exception) {
        log.error("DataIntegrityViolationException: ", exception);

        String message = "Lỗi toàn vẹn dữ liệu (có thể do dữ liệu quá dài hoặc trùng lặp).";
        if (exception.getCause() != null && exception.getCause().getCause() != null) {
            String rawMessage = exception.getCause().getCause().getMessage();
            if (rawMessage != null && rawMessage.contains("Duplicate entry")) {
                message = "Dữ liệu bạn nhập đã tồn tại trong hệ thống (số điện thoại hoặc thông tin khác bị trùng). Vui lòng kiểm tra lại.";
            } else {
                message = "Lỗi hệ thống: Không thể lưu dữ liệu do vi phạm ràng buộc.";
            }
        }

        ApiResponse apiResponse = ApiResponse.builder()
                .code(ErrorCode.UNCATEGORIZED_EXCEPTION.getCode())
                .message(message)
                .build();
        return ResponseEntity.badRequest().body(apiResponse);
    }

    @ExceptionHandler(value = org.springframework.dao.OptimisticLockingFailureException.class)
    ResponseEntity<ApiResponse> handlingOptimisticLocking(
            org.springframework.dao.OptimisticLockingFailureException exception) {
        log.warn("OptimisticLockingFailureException: ", exception);
        return ResponseEntity.status(org.springframework.http.HttpStatus.CONFLICT)
                .body(ApiResponse.builder()
                        .code(409)
                        .message("Trạng thái khóa học đã thay đổi bởi người khác, vui lòng tải lại trang.")
                        .build());
    }

    @ExceptionHandler(value = IllegalStateException.class)
    ResponseEntity<ApiResponse> handlingIllegalState(IllegalStateException exception) {
        log.warn("IllegalStateException: ", exception);
        return ResponseEntity.status(org.springframework.http.HttpStatus.TOO_MANY_REQUESTS)
                .body(ApiResponse.builder()
                        .code(429)
                        .message(exception.getMessage())
                        .build());
    }

    @ExceptionHandler(value = IllegalArgumentException.class)
    ResponseEntity<ApiResponse> handlingIllegalArgument(IllegalArgumentException exception) {
        log.warn("IllegalArgumentException: ", exception);
        return ResponseEntity.status(org.springframework.http.HttpStatus.BAD_REQUEST)
                .body(ApiResponse.builder()
                        .code(400)
                        .message(exception.getMessage())
                        .build());
    }

    @ExceptionHandler(value = org.springframework.web.multipart.MultipartException.class)
    ResponseEntity<ApiResponse> handlingMultipartException(
            org.springframework.web.multipart.MultipartException exception) {
        log.warn("MultipartException: ", exception);
        return ResponseEntity.status(org.springframework.http.HttpStatus.BAD_REQUEST)
                .body(ApiResponse.builder()
                        .code(400)
                        .message("Lỗi upload file: " + exception.getMessage())
                        .build());
    }

    @ExceptionHandler(value = org.springframework.web.bind.MissingServletRequestParameterException.class)
    ResponseEntity<ApiResponse> handlingMissingParams(
            org.springframework.web.bind.MissingServletRequestParameterException exception) {
        log.warn("MissingServletRequestParameterException: ", exception);
        return ResponseEntity.status(org.springframework.http.HttpStatus.BAD_REQUEST)
                .body(ApiResponse.builder()
                        .code(400)
                        .message("Thiếu tham số: " + exception.getParameterName())
                        .build());
    }

    @ExceptionHandler(value = org.springframework.web.multipart.support.MissingServletRequestPartException.class)
    ResponseEntity<ApiResponse> handlingMissingPart(
            org.springframework.web.multipart.support.MissingServletRequestPartException exception) {
        log.warn("MissingServletRequestPartException: ", exception);
        return ResponseEntity.status(org.springframework.http.HttpStatus.BAD_REQUEST)
                .body(ApiResponse.builder()
                        .code(400)
                        .message("Thiếu phần dữ liệu: " + exception.getRequestPartName())
                        .build());
    }

    @ExceptionHandler(value = org.springframework.http.converter.HttpMessageNotReadableException.class)
    ResponseEntity<ApiResponse> handlingNotReadable(
            org.springframework.http.converter.HttpMessageNotReadableException exception) {
        log.warn("HttpMessageNotReadableException: ", exception);
        return ResponseEntity.status(org.springframework.http.HttpStatus.BAD_REQUEST)
                .body(ApiResponse.builder()
                        .code(400)
                        .message("Lỗi định dạng dữ liệu (JSON không hợp lệ hoặc sai kiểu dữ liệu)")
                        .build());
    }
}
