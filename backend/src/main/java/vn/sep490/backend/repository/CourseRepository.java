package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.Course;
import vn.sep490.backend.enums.CourseStatus;

import java.math.BigDecimal;
import java.util.Optional;

@Repository
public interface CourseRepository extends JpaRepository<Course, Long> {

    // ─── Manager queries ───────────────────────────────────────────────────────

    @Query("SELECT c FROM Course c WHERE c.isActive = true AND (c.createdBy = :createdBy OR c.status = vn.sep490.backend.enums.CourseStatus.PUBLISHED) AND c.liveCourse IS NULL " +
           "AND (:status IS NULL OR c.status = :status) " +
           "AND (:editStatus IS NULL OR c.editStatus = :editStatus) " +
           "AND (:category IS NULL OR c.category = :category) " +
           "AND (:search IS NULL OR LOWER(c.name) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY CASE WHEN c.status = vn.sep490.backend.enums.CourseStatus.DEACTIVATED THEN 1 ELSE 0 END, c.updatedAt DESC")
    Page<Course> findByCreatedByAndFilters(
            @Param("createdBy") String createdBy,
            @Param("status") CourseStatus status,
            @Param("editStatus") vn.sep490.backend.enums.CourseEditStatus editStatus,
            @Param("search") String search,
            @Param("category") vn.sep490.backend.enums.CourseCategory category,
            Pageable pageable);

    @Query("SELECT c FROM Course c WHERE " +
           "(c.status = vn.sep490.backend.enums.CourseStatus.PENDING_APPROVAL AND c.liveCourse IS NULL AND :type = 'NEW') OR " +
           "(c.editStatus = vn.sep490.backend.enums.CourseEditStatus.PENDING_UPDATE AND c.liveCourse IS NOT NULL AND :type = 'UPDATE') OR " +
           "(c.editStatus = vn.sep490.backend.enums.CourseEditStatus.PENDING_DEACTIVATE AND c.liveCourse IS NULL AND :type = 'DEACTIVATION')")
    Page<Course> findPendingApprovals(@Param("type") String type, Pageable pageable);

    boolean existsByName(String name);

    Optional<Course> findByName(String name);

    // ─── UC-06: Public Catalog queries (BR-1, BR-2, BR-3) ────────────────────

    /**
     * BR-1: WHERE status = PUBLISHED
     * BR-2: liveCourse IS NULL  → always reads the Live record, never shadow drafts
     * BR-3: keyword search on name (LOWER for case-insensitivity)
     *        price range filter (minCost / maxCost, nullable = "all")
     *        sort handled by Pageable (default createdAt DESC, size 12)
     */
    @Query("SELECT c FROM Course c " +
           "WHERE c.status = vn.sep490.backend.enums.CourseStatus.PUBLISHED " +
           "AND c.liveCourse IS NULL " +
           "AND (:category IS NULL OR c.category = :category) " +
           "AND (:keyword IS NULL OR LOWER(c.name) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "     OR LOWER(c.description) LIKE LOWER(CONCAT('%', :keyword, '%'))) " +
           "AND (:minCost IS NULL OR c.totalCost >= :minCost) " +
           "AND (:maxCost IS NULL OR c.totalCost <= :maxCost)")
    Page<Course> findPublishedCatalog(
            @Param("keyword") String keyword,
            @Param("category") vn.sep490.backend.enums.CourseCategory category,
            @Param("minCost") BigDecimal minCost,
            @Param("maxCost") BigDecimal maxCost,
            Pageable pageable);

    /**
     * BR-1: Only PUBLISHED courses are accessible.
     * BR-2: liveCourse IS NULL → Live record only, drafts are excluded.
     * Ex-1: Returns Optional.empty() when status != PUBLISHED → triggers 404.
     */
    @Query("SELECT c FROM Course c " +
           "WHERE c.courseId = :id " +
           "AND c.status = vn.sep490.backend.enums.CourseStatus.PUBLISHED " +
           "AND c.liveCourse IS NULL")
    Optional<Course> findPublishedById(@Param("id") Long id);

    long countByStatusAndLiveCourseIsNull(vn.sep490.backend.enums.CourseStatus status);
}

