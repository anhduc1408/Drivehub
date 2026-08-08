package vn.sep490.backend.enums;

public enum TransactionStatus {
    PENDING_PAYMENT,
    PAID,
    PAID_LATE,
    PAID_LATE_CONFLICT,
    CANCELED,

    // Deprecated old statuses for DB backward compatibility
    @Deprecated
    PENDING,
    @Deprecated
    SUCCESS,
    @Deprecated
    FAILED
}