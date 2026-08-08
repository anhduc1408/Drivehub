// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\repository\InstructorProfileRepository.java
package vn.sep490.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.InstructorProfile;

import java.util.List;
import java.util.Optional;

@Repository
public interface InstructorProfileRepository extends JpaRepository<InstructorProfile, Long> {

    Optional<InstructorProfile> findByUser_UserId(Integer userId);

    List<InstructorProfile> findByLearningLocation_LearningLocationId(Long learningLocationId);

    List<InstructorProfile> findByLearningLocation_LearningLocationIdAndCourse_CourseId(Long learningLocationId, Long courseId);

    boolean existsByLearningLocation_LearningLocationId(Long learningLocationId);
}
