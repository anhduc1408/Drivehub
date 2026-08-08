// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\repository\LatePaymentRequestRepository.java
package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.LatePaymentRequest;
import vn.sep490.backend.enums.RequestStatus;

@Repository
public interface LatePaymentRequestRepository extends JpaRepository<LatePaymentRequest, Long> {
    Page<LatePaymentRequest> findByLearner_UserIdOrderByCreatedAtDesc(int userId, Pageable pageable);
    boolean existsByRegistrationFeePlan_RegistrationFeePlanIdAndStatus(Long planId, RequestStatus status);
    Page<LatePaymentRequest> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
