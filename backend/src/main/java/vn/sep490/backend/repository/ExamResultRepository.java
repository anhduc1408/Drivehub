// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\repository\ExamResultRepository.java
package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.ExamResult;

import java.util.List;

@Repository
public interface ExamResultRepository extends JpaRepository<ExamResult, Long> {
    Page<ExamResult> findByLearner_UserId(int userId, Pageable pageable);
    List<ExamResult> findByLearner_UserIdOrderByCreatedAtDesc(int userId);
}
