package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.SalaryConfigCommission;

import java.time.LocalDate;
import java.util.Optional;

@Repository
public interface SalaryConfigCommissionRepository extends JpaRepository<SalaryConfigCommission, Long> {

    Page<SalaryConfigCommission> findAllByIsActiveTrue(Pageable pageable);

    Optional<SalaryConfigCommission> findFirstByCourse_CourseIdAndEffectiveFromLessThanEqualOrderByEffectiveFromDesc(
            Long courseId, LocalDate date);

    /** Tìm commission exact theo course + effectiveFrom (dùng để upsert) */
    Optional<SalaryConfigCommission> findByCourse_CourseIdAndEffectiveFrom(Long courseId, LocalDate effectiveFrom);

    /** Xóa tất cả commission của course theo ngày hiệu lực (dùng khi xóa config) */
    void deleteByCourse_CourseIdAndEffectiveFrom(Long courseId, LocalDate effectiveFrom);

    @Query("SELECT s FROM SalaryConfigCommission s WHERE s.isActive = true AND s.course.courseId = :courseId ORDER BY s.effectiveFrom DESC")
    Page<SalaryConfigCommission> findByCourseId(@Param("courseId") Long courseId, Pageable pageable);
}
