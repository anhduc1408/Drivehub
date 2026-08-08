// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\service\ScheduleSwapService.java
package vn.sep490.backend.service;

import vn.sep490.backend.dto.request.ScheduleSwapRequestDto;
import vn.sep490.backend.dto.response.ScheduleSwapResponseDto;

import java.util.List;

public interface ScheduleSwapService {
    ScheduleSwapResponseDto createSwapRequest(ScheduleSwapRequestDto request, String username);
    List<ScheduleSwapResponseDto> getPendingRequests(String username);
    void approveSwapRequest(Long requestId, String username);
    void rejectSwapRequest(Long requestId, String reason, String username);
}
