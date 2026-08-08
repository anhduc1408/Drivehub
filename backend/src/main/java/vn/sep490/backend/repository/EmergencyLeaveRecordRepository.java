package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.EmergencyLeaveRecord;

import java.util.List;

@Repository
public interface EmergencyLeaveRecordRepository extends JpaRepository<EmergencyLeaveRecord, Long> {

    /** Lấy tất cả đơn nghỉ khẩn cấp của một giảng viên, sắp xếp theo ngày mới nhất */
    List<EmergencyLeaveRecord> findByInstructor_UserIdOrderByLeaveDateDescCreatedAtDesc(Integer instructorId);

    /** Lấy có phân trang */
    Page<EmergencyLeaveRecord> findByInstructor_UserIdOrderByLeaveDateDescCreatedAtDesc(Integer instructorId, Pageable pageable);

    /** Manager xem tất cả đơn nghỉ khẩn cấp của tất cả giảng viên */
    @Query("SELECT e FROM EmergencyLeaveRecord e ORDER BY e.leaveDate DESC, e.createdAt DESC")
    Page<EmergencyLeaveRecord> findAllOrderByLeaveDateDesc(Pageable pageable);
}
