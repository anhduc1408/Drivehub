package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.Lead;
import vn.sep490.backend.enums.LeadStatus;

@Repository
public interface LeadRepository extends JpaRepository<Lead, Long> {

    @Query("SELECT l FROM Lead l WHERE l.assignTo.userId = :saleId " +
           "AND (:status IS NULL OR l.status = :status) " +
           "AND (:courseId IS NULL OR l.course.courseId = :courseId) " +
           "AND (:search IS NULL OR LOWER(l.name) LIKE LOWER(CONCAT('%', :search, '%')) OR l.phone LIKE CONCAT('%', :search, '%'))")
    Page<Lead> findBySaleAndFilters(
            @Param("saleId") int saleId,
            @Param("status") LeadStatus status,
            @Param("courseId") Long courseId,
            @Param("search") String search,
            Pageable pageable);

    boolean existsByPhoneAndStatus(String phone, LeadStatus status);

    long countByAssignToUserIdAndStatus(int userId, LeadStatus status);
}
