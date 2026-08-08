package vn.sep490.backend.service;

import vn.sep490.backend.dto.response.SalaryDetailResponse;

public interface SalaryDetailService {

    /**
     * Lấy chi tiết lương INSTRUCTOR theo tháng/năm.
     */
    SalaryDetailResponse getInstructorSalary(int month, int year, String userEmail);

    /**
     * Lấy chi tiết lương SALE theo tháng/năm.
     */
    SalaryDetailResponse getSaleSalary(int month, int year, String userEmail);

    /**
     * Xuất Excel — role xác định loại lương cần xuất.
     * role: "INSTRUCTOR" hoặc "SALE"
     */
    byte[] exportSalaryExcel(int month, int year, String userEmail, String role);
}
