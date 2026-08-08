package vn.sep490.backend.dto.response;

import java.math.BigDecimal;

public record CourseEnrollResponse(
    String orderCode,
    String checkoutUrl,
    BigDecimal targetPrice
) {}
