package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record ProfileRejectRequest(
    @NotBlank(message = "Rejection reason is required") 
    String rejectionReason,
    
    @NotNull(message = "Version is required for optimistic locking") 
    Integer version
) {}
