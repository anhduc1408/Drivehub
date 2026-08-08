package vn.sep490.backend.dto.response;

import java.math.BigDecimal;

public record CourseFeeBatchResponse(
    Long courseFeeBatchId,
    String name,
    BigDecimal cost,
    Integer duration
) {}
