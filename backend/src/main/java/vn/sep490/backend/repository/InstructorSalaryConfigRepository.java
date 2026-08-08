// c:/Code/DoAn/backend/src/main/java/vn/sep490/backend/repository/InstructorSalaryConfigRepository.java
package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.InstructorSalaryConfig;

import java.time.LocalDate;
import java.util.Optional;

@Repository
public interface InstructorSalaryConfigRepository extends JpaRepository<InstructorSalaryConfig, Long> {

    Optional<InstructorSalaryConfig> findFirstByCourse_CourseIdAndEffectiveFromLessThanEqualOrderByEffectiveFromDesc(
            Long courseId, LocalDate date);

    /** Lấy tất cả cấu hình còn active (dùng cho getAll) */
    Page<InstructorSalaryConfig> findByIsActiveTrue(Pageable pageable);

    /** Lấy cấu hình active theo courseId (dùng cho getAll với filter) */
    Page<InstructorSalaryConfig> findByCourse_CourseIdAndIsActiveTrue(Long courseId, Pageable pageable);
}
