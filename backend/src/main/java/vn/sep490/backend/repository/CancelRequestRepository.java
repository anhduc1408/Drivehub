package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.CancelRequest;
import vn.sep490.backend.enums.CancelRequestStatus;

import java.util.List;
import java.util.Optional;

@Repository
public interface CancelRequestRepository extends JpaRepository<CancelRequest, Long> {

    Optional<CancelRequest> findByBookingBookingIdAndStatus(Long bookingId, CancelRequestStatus status);

    List<CancelRequest> findByStatus(CancelRequestStatus status);

    /** Lọc theo status + instructor (dùng cho tab PENDING) */
    Page<CancelRequest> findByStatusAndBookingInstructorUserId(
            CancelRequestStatus status,
            Integer instructorId,
            Pageable pageable);

    /** Tất cả đơn của instructor (mọi trạng thái) */
    Page<CancelRequest> findByBookingInstructorUserId(
            Integer instructorId,
            Pageable pageable);

    /** Đếm số đơn PENDING của instructor – dùng cho sidebar badge */
    long countByStatusAndBookingInstructorUserId(
            CancelRequestStatus status,
            Integer instructorId);
}
