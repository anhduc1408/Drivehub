package vn.sep490.backend.dto.request;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class SalaryPolicyRequest {

    /** ID khóa học */
    private Long courseId;

    /** Mức lương theo giờ cho giảng viên xe trung tâm (CENTER_VEHICLE) */
    private BigDecimal baseSlotRate;

    /** Mức lương theo giờ cho giảng viên xe cá nhân (PRIVATE_VEHICLE) */
    private BigDecimal privateVehicleSlotRate;

    /** Thưởng hoàn thành DAT khi học viên dùng xe Trung tâm */
    private BigDecimal datCompletionBonus;

    /** Thưởng hoàn thành DAT khi học viên dùng xe Cá nhân */
    private BigDecimal privateVehicleDatBonus;

    /** Hoa hồng tuyển sinh theo đầu học viên */
    private BigDecimal commissionAmount;

    /** Ngày có hiệu lực */
    private LocalDate effectiveFrom;
}
