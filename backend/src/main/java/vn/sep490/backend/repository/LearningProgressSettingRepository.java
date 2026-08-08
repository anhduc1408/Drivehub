package vn.sep490.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.LearningProgressSetting;

import java.util.Optional;

@Repository
public interface LearningProgressSettingRepository extends JpaRepository<LearningProgressSetting, Long> {
    Optional<LearningProgressSetting> findByNameIgnoreCase(String name);
}
