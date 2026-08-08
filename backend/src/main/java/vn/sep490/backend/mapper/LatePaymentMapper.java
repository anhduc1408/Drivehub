// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\mapper\LatePaymentMapper.java
package vn.sep490.backend.mapper;

import org.springframework.stereotype.Component;
import vn.sep490.backend.dto.response.LatePaymentResponseDto;
import vn.sep490.backend.entity.LatePaymentRequest;

@Component
public class LatePaymentMapper {

    public LatePaymentResponseDto toLatePaymentResponseDto(LatePaymentRequest request) {
        if (request == null) {
            return null;
        }

        return new LatePaymentResponseDto(
            request.getLatePaymentRequestId(),
            request.getLearner() != null ? request.getLearner().getFullName() : null,
            request.getRegistrationFeePlan() != null ? request.getRegistrationFeePlan().getName() : null,
            request.getRegistrationFeePlan() != null ? request.getRegistrationFeePlan().getAmount() : null,
            request.getRegistrationFeePlan() != null ? request.getRegistrationFeePlan().getDueDate() : null,
            request.getExpectedPayDate(),
            request.getReason(),
            request.getStatus() != null ? request.getStatus().name() : null,
            request.getCreatedAt(),
            request.getRejectReason()
        );
    }
}
