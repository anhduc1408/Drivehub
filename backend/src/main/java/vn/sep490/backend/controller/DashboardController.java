package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.DashboardStatsResponse;
import vn.sep490.backend.service.DashboardService;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/dashboard")
@RequiredArgsConstructor
@Tag(name = "Dashboard Reports", description = "Endpoints phục vụ thống kê và xuất báo cáo trên Dashboard (Yêu cầu OWNER)")
public class DashboardController {

    private final DashboardService dashboardService;

    @Operation(summary = "Lấy dữ liệu thống kê tổng quan (Doanh thu, học viên, lớp học...)")
    @GetMapping("/stats")
    public ApiResponse<DashboardStatsResponse> getStats(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

        DashboardStatsResponse result = dashboardService.getDashboardStats(startDate, endDate);
        return ApiResponse.<DashboardStatsResponse>builder()
                .result(result)
                .success(true)
                .build();
    }

    @Operation(summary = "Xuất file báo cáo thống kê (Excel)")
    @GetMapping("/export")
    public ResponseEntity<byte[]> exportStats(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

        byte[] excelBytes = dashboardService.exportDashboardStatsExcel(startDate, endDate);
        String filename = String.format("bao_cao_thong_ke_%s_den_%s.xlsx", startDate, endDate);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(
                        MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(excelBytes);
    }
}
