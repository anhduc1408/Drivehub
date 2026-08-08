// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\dto\response\BulkCancelResponse.java
package vn.sep490.backend.dto.response;

public record BulkCancelResponse(
    String message,
    long cancelledCount
) {}
