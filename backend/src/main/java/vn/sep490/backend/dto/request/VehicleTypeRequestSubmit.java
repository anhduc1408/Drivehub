package vn.sep490.backend.dto.request;

import jakarta.validation.constraints.NotNull;
import vn.sep490.backend.enums.VehicleType;

public record VehicleTypeRequestSubmit(
        @NotNull(message = "bookingId không được để trống")
        Long bookingId,

        @NotNull(message = "Loại xe không được để trống")
        VehicleType requestedType,

        String note
) {}
