package vn.sep490.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.LearnerProgress;

import java.util.List;

@Repository
public interface LearnerProgressRepository extends JpaRepository<LearnerProgress, Long> {
    List<LearnerProgress> findByLearnerProfileLearnerProfileId(Integer learnerProfileId);
    boolean existsByLearnerProfileLearnerProfileIdAndCourseCourseIdAndProgressSettingProgressSettingId(
            Integer learnerProfileId, Long courseId, Long progressSettingId);
}
