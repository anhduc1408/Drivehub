package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.VehicleTypeRequest;
import vn.sep490.backend.enums.RequestStatus;

import java.util.List;
import java.util.Optional;

@Repository
public interface VehicleTypeRequestRepository extends JpaRepository<VehicleTypeRequest, Long> {

    // Tìm yêu cầu của một buổi dạy cụ thể (mới nhất)
    Optional<VehicleTypeRequest> findTopByBooking_BookingIdOrderByCreatedAtDesc(Long bookingId);

    // Kiểm tra booking đã có yêu cầu PENDING chưa
    boolean existsByBooking_BookingIdAndStatus(Long bookingId, RequestStatus status);

    // Danh sách yêu cầu của giảng viên (for instructor view)
    Page<VehicleTypeRequest> findByInstructor_UserIdOrderByCreatedAtDesc(Integer instructorId, Pageable pageable);

    // Danh sách tất cả yêu cầu theo trạng thái (for Owner)
    Page<VehicleTypeRequest> findByStatusOrderByCreatedAtDesc(RequestStatus status, Pageable pageable);

    // Tất cả yêu cầu (Owner xem hết)
    Page<VehicleTypeRequest> findAllByOrderByCreatedAtDesc(Pageable pageable);

    // Lấy vehicleTypeRequestId theo bookingId (để trả về status trên slot)
    @Query("SELECT v FROM VehicleTypeRequest v WHERE v.booking.bookingId = :bookingId ORDER BY v.createdAt DESC")
    List<VehicleTypeRequest> findAllByBookingId(@Param("bookingId") Long bookingId);
}
