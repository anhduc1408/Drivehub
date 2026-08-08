package vn.sep490.backend.dto.response;

import lombok.Builder;
import lombok.Data;
import vn.sep490.backend.enums.VehicleType;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class SalaryDetailResponse {

    // Thông tin người dùng
    private String userName;
    private String userEmail;
    private String role;
    private int month;
    private int year;

    // Loại xe áp dụng (chỉ dành cho INSTRUCTOR)
    private VehicleType vehicleType;
    private String vehicleTypeLabel;

    // Danh sách các dòng chi tiết lương
    private List<SalaryItemDto> salaryItems;

    // Tổng hợp
    private BigDecimal totalTeachingSalary;   // Tổng lương dạy (INSTRUCTOR)
    private BigDecimal totalDatBonus;          // Tổng thưởng DAT (INSTRUCTOR)
    private BigDecimal totalCommission;        // Tổng hoa hồng (SALE)
    private BigDecimal grandTotal;             // Tổng cộng

    // Cảnh báo: số buổi chưa xác nhận loại xe (vehicleType vẫn là mặc định)
    private int unconfirmedVehicleSlots;

    @Data
    @Builder
    public static class SalaryItemDto {
        private String courseName;
        private String itemType;          // "TEACHING_CENTER", "TEACHING_PRIVATE", "DAT_BONUS", "COMMISSION"
        private String itemTypeLabel;     // Nhãn tiếng Việt
        private VehicleType vehicleType;  // null nếu không phải buổi dạy
        private int quantity;             // số buổi / số hồ sơ / số DAT
        private BigDecimal unitRate;      // đơn giá mỗi đơn vị
        private BigDecimal subtotal;      // quantity × unitRate
    }
}
