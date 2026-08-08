package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.BatchUpdateRequest;
import vn.sep490.backend.enums.BatchUpdateRequestStatus;

import java.util.Optional;

@Repository
public interface BatchUpdateRequestRepository extends JpaRepository<BatchUpdateRequest, Long> {

    /** Kiểm tra có yêu cầu PENDING nào cho lớp này không (BR-39: max 1 PENDING) */
    boolean existsByBatch_BatchIdAndStatus(Long batchId, BatchUpdateRequestStatus status);

    /** Tìm yêu cầu PENDING hiện tại của lớp */
    Optional<BatchUpdateRequest> findByBatch_BatchIdAndStatus(Long batchId, BatchUpdateRequestStatus status);

    /** Danh sách tất cả yêu cầu cập nhật PENDING cho Owner */
    @Query("""
        SELECT r FROM BatchUpdateRequest r
        JOIN FETCH r.batch b
        JOIN FETCH b.course c
        WHERE r.status = vn.sep490.backend.enums.BatchUpdateRequestStatus.PENDING
        ORDER BY r.createdAt DESC
    """)
    Page<BatchUpdateRequest> findAllPending(Pageable pageable);
}
