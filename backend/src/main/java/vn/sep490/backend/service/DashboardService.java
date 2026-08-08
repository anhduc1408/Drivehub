package vn.sep490.backend.service;

import vn.sep490.backend.dto.response.DashboardStatsResponse;
import java.time.LocalDate;

public interface DashboardService {
    DashboardStatsResponse getDashboardStats(LocalDate startDate, LocalDate endDate);
    byte[] exportDashboardStatsExcel(LocalDate startDate, LocalDate endDate);
}
