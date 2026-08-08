package vn.sep490.backend.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;
import vn.sep490.backend.dto.request.validation.DraftGroup;
import vn.sep490.backend.dto.request.validation.SubmitGroup;

public record CourseRequest(
    @NotNull(message = "Hạng xe không được để trống", groups = {DraftGroup.class, SubmitGroup.class})
    vn.sep490.backend.enums.CourseCategory category,

    @NotBlank(message = "Course name is mandatory", groups = {DraftGroup.class, SubmitGroup.class})
    @Size(max = 255, message = "Course name must be less than 255 characters", groups = {DraftGroup.class, SubmitGroup.class})
    String name,

    @NotBlank(message = "Course description is mandatory", groups = SubmitGroup.class)
    @Size(max = 255, message = "Course description must be less than 255 characters", groups = SubmitGroup.class)
    String description,

    String content,

    @Size(max = 100, message = "Duration must be less than 100 characters", groups = SubmitGroup.class)
    String duration,

    @NotNull(message = "Total cost is mandatory", groups = SubmitGroup.class)
    @jakarta.validation.constraints.Min(value = 100000, message = "Tổng chi phí phải lớn hơn hoặc bằng 100.000 VNĐ", groups = SubmitGroup.class)
    BigDecimal totalCost,

    @Size(max = 255, message = "Image URL must be less than 255 characters", groups = SubmitGroup.class)
    String image,

    String note,

    String status,
    
    Long version,

    @Valid
    List<CourseFeeBatchRequest> feeBatches
) {}
