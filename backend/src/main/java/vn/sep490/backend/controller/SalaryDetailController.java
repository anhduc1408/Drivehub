package vn.sep490.backend.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.dto.response.SalaryDetailResponse;
import vn.sep490.backend.service.SalaryDetailService;

import java.nio.charset.StandardCharsets;
import java.security.Principal;

@RestController
@RequestMapping("/api/v1/salary")
@RequiredArgsConstructor
public class SalaryDetailController {

    private final SalaryDetailService salaryDetailService;

    // ─── INSTRUCTOR ───────────────────────────────────────────────────────────

    @GetMapping("/instructor/detail")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<ApiResponse<SalaryDetailResponse>> getInstructorSalary(
            @RequestParam int month,
            @RequestParam int year,
            Principal principal) {

        SalaryDetailResponse response = salaryDetailService.getInstructorSalary(month, year, principal.getName());
        return ResponseEntity.ok(ApiResponse.<SalaryDetailResponse>builder()
                .code(200)
                .result(response)
                .build());
    }

    @GetMapping("/instructor/export")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<byte[]> exportInstructorSalaryExcel(
            @RequestParam int month,
            @RequestParam int year,
            Principal principal) {

        byte[] excelBytes = salaryDetailService.exportSalaryExcel(month, year, principal.getName(), "INSTRUCTOR");
        return buildExcelResponse(excelBytes, month, year);
    }

    // ─── SALE ─────────────────────────────────────────────────────────────────

    @GetMapping("/sale/detail")
    @PreAuthorize("hasRole('SALE')")
    public ResponseEntity<ApiResponse<SalaryDetailResponse>> getSaleSalary(
            @RequestParam int month,
            @RequestParam int year,
            Principal principal) {

        SalaryDetailResponse response = salaryDetailService.getSaleSalary(month, year, principal.getName());
        return ResponseEntity.ok(ApiResponse.<SalaryDetailResponse>builder()
                .code(200)
                .result(response)
                .build());
    }

    @GetMapping("/sale/export")
    @PreAuthorize("hasRole('SALE')")
    public ResponseEntity<byte[]> exportSaleSalaryExcel(
            @RequestParam int month,
            @RequestParam int year,
            Principal principal) {

        byte[] excelBytes = salaryDetailService.exportSalaryExcel(month, year, principal.getName(), "SALE");
        return buildExcelResponse(excelBytes, month, year);
    }

    // ─── Helper ───────────────────────────────────────────────────────────────

    private ResponseEntity<byte[]> buildExcelResponse(byte[] excelBytes, int month, int year) {
        String fileName = "bang_luong_thang_" + month + "_" + year + ".xlsx";
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
        headers.setContentDisposition(ContentDisposition.attachment()
                .filename(fileName, StandardCharsets.UTF_8)
                .build());
        headers.setContentLength(excelBytes.length);
        return ResponseEntity.ok().headers(headers).body(excelBytes);
    }
}
