package vn.sep490.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.CourseFeeBatch;

import java.util.List;

@Repository
public interface CourseFeeBatchRepository extends JpaRepository<CourseFeeBatch, Long> {
    List<CourseFeeBatch> findByCourse_CourseId(Long courseId);
}
