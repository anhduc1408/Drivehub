package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.ComplaintRequest;
import vn.sep490.backend.enums.RequestStatus;

@Repository
public interface ComplaintRequestRepository extends JpaRepository<ComplaintRequest, Long> {
    Page<ComplaintRequest> findByUser_UserIdOrderByCreatedAtDesc(int userId, Pageable pageable);
    Page<ComplaintRequest> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Page<ComplaintRequest> findAllByStatusOrderByCreatedAtDesc(RequestStatus status, Pageable pageable);
}
