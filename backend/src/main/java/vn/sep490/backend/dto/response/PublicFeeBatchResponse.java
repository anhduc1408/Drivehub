// backend/src/main/java/vn/sep490/backend/dto/response/PublicFeeBatchResponse.java
package vn.sep490.backend.dto.response;

import java.math.BigDecimal;

/**
 * Lightweight read-only DTO for a single fee installment batch.
 * Exposed on the public catalog - no internal IDs are included.
 */
public record PublicFeeBatchResponse(
        Long courseFeeBatchId,
        String name,
        BigDecimal cost,
        Integer duration
) {}
