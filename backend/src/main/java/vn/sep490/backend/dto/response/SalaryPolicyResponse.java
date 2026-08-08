package vn.sep490.backend.dto.response;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class SalaryPolicyResponse {

    private Long id;

    private Long courseId;
    private String courseName;

    /** Mức lương theo giờ – giảng viên dùng xe Trung tâm */
    private BigDecimal baseSlotRate;

    /** Mức lương theo giờ – giảng viên dùng xe Cá nhân */
    private BigDecimal privateVehicleSlotRate;

    /** Thưởng hoàn thành DAT khi học viên dùng xe Trung tâm */
    private BigDecimal datCompletionBonus;

    /** Thưởng hoàn thành DAT khi học viên dùng xe Cá nhân */
    private BigDecimal privateVehicleDatBonus;

    /** Hoa hồng tuyển sinh */
    private BigDecimal commissionAmount;

    /** Ngày có hiệu lực */
    private LocalDate effectiveFrom;

    private LocalDateTime createdAt;
    private String createdBy;
    private LocalDateTime updatedAt;
}
