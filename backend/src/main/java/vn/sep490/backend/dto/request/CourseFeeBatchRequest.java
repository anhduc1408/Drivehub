package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import vn.sep490.backend.dto.request.validation.SubmitGroup;

public record CourseFeeBatchRequest(
    @NotBlank(message = "Fee batch name is mandatory", groups = SubmitGroup.class)
    @Size(max = 100, message = "Fee batch name must be less than 100 characters", groups = SubmitGroup.class)
    String name,

    @NotNull(message = "Cost is mandatory", groups = SubmitGroup.class)
    @jakarta.validation.constraints.Min(value = 10000, message = "Chi phí phải lớn hơn hoặc bằng 10.000 VNĐ", groups = SubmitGroup.class)
    BigDecimal cost,

    @NotNull(message = "Duration is mandatory", groups = SubmitGroup.class)
    Integer duration
) {}
