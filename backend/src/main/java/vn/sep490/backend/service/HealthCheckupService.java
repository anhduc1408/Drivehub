// d:\SE_GRA_ELE\drivehub\backend\src\main\java\vn\sep490\backend\service\HealthCheckupService.java
package vn.sep490.backend.service;

import vn.sep490.backend.dto.request.BulkUpdateMedicalStatusRequest;
import vn.sep490.backend.dto.response.HealthCheckupLearnerResponse;
import vn.sep490.backend.dto.response.PageResponse;

import java.util.List;

/**
 * Service interface for UC-59, UC-60, UC-61.
 */
public interface HealthCheckupService {

    /**
     * UC-59: Search learners by medical exam date range (paginated).
     */
    PageResponse<HealthCheckupLearnerResponse> searchByDateRange(
            String fromDate,
            String toDate,
            int page,
            int size
    );

    /**
     * UC-60: Search a specific learner by email or phone number (exact match).
     */
    List<HealthCheckupLearnerResponse> searchByEmailOrPhone(String keyword);

    /**
     * UC-61: Bulk update medical status with idempotency and optimistic locking.
     */
    void bulkUpdateMedicalStatus(BulkUpdateMedicalStatusRequest request, Integer managerId);
}
