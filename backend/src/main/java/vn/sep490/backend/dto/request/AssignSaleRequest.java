package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AssignSaleRequest {
    @NotNull(message = "Sale ID is required")
    private Integer saleId;

    @NotNull(message = "Version is required for Optimistic Locking")
    private Integer version;
}
