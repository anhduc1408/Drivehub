// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\dto\response\ScheduleSwapResponseDto.java
package vn.sep490.backend.dto.response;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record ScheduleSwapResponseDto(
    Long swapRequestId,
    int senderId,
    String senderName,
    int receiverId,
    String receiverName,
    String swapType,
    LocalDate targetDate,
    Integer timeSlot,
    String note,
    String status,
    LocalDateTime createdAt
) {}
