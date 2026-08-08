package vn.sep490.backend.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.Batch;
import vn.sep490.backend.enums.BatchStatus;

import java.util.List;
import java.util.Optional;

@Repository
public interface BatchRepository extends JpaRepository<Batch, Long> {

    @Query("SELECT b FROM Batch b JOIN FETCH b.course WHERE b.course.courseId = :courseId AND b.isActive = true ORDER BY b.name ASC")
    List<Batch> findActiveBatchesByCourseId(@Param("courseId") Long courseId);

    @Query("SELECT b FROM Batch b JOIN FETCH b.course WHERE b.isActive = true ORDER BY b.name ASC")
    List<Batch> findAllActiveBatches();

    // ─── Uniqueness check ──────────────────────────────────────────────
    boolean existsByNameIgnoreCaseAndIsActiveTrue(String name);

    boolean existsByNameIgnoreCaseAndBatchIdNotAndIsActiveTrue(String name, Long batchId);

    // ─── Paginated list with Maker Data Isolation (BR-35) ──────────────
    @Query("""
        SELECT b FROM Batch b
        LEFT JOIN FETCH b.course c
        LEFT JOIN FETCH b.examLocation el
        WHERE b.isActive = true
          AND (b.status <> vn.sep490.backend.enums.BatchStatus.DRAFTING OR b.createdBy = :actorId)
          AND (:search IS NULL OR LOWER(b.name) LIKE LOWER(CONCAT('%', :search, '%')))
          AND (:status IS NULL OR b.status = :status)
          AND (:courseId IS NULL OR c.courseId = :courseId)
          AND (:hasPendingUpdate IS NULL OR 
               (:hasPendingUpdate = true AND EXISTS (SELECT 1 FROM BatchUpdateRequest ur WHERE ur.batch = b AND ur.status = vn.sep490.backend.enums.BatchUpdateRequestStatus.PENDING)) OR
               (:hasPendingUpdate = false AND NOT EXISTS (SELECT 1 FROM BatchUpdateRequest ur WHERE ur.batch = b AND ur.status = vn.sep490.backend.enums.BatchUpdateRequestStatus.PENDING))
              )
        ORDER BY b.updatedAt DESC
    """)
    Page<Batch> findBatchesWithIsolation(
        @Param("actorId") String actorId,
        @Param("search") String search,
        @Param("status") BatchStatus status,
        @Param("courseId") Long courseId,
        @Param("hasPendingUpdate") Boolean hasPendingUpdate,
        Pageable pageable
    );

    // ─── Pessimistic Lock for enrollment ───────────────────────────────
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Batch b WHERE b.batchId = :id")
    Optional<Batch> findByIdWithPessimisticLock(@Param("id") Long id);

    // ─── Pending approvals for Owner ───────────────────────────────────
    @Query("""
        SELECT b FROM Batch b
        LEFT JOIN FETCH b.course c
        LEFT JOIN FETCH b.examLocation el
        WHERE b.isActive = true
          AND b.status = vn.sep490.backend.enums.BatchStatus.PENDING_APPROVAL
        ORDER BY b.updatedAt DESC
    """)
    Page<Batch> findPendingApprovals(Pageable pageable);
}
