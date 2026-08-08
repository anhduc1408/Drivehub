package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.LearnerProfile;
import vn.sep490.backend.enums.ProfileStatus;

import java.util.Optional;
import java.util.List;

@Repository
public interface LearnerProfileRepository extends JpaRepository<LearnerProfile, Integer> {
    Optional<LearnerProfile> findByUser_UserId(Integer userId);
    Optional<LearnerProfile> findByCccdNumber(String cccdNumber);
    List<LearnerProfile> findByCccdNumberIn(List<String> cccdNumbers);


}
