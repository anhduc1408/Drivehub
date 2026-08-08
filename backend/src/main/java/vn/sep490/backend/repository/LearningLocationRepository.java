// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\repository\LearningLocationRepository.java
package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.LearningLocation;

import java.util.List;

@Repository
public interface LearningLocationRepository extends JpaRepository<LearningLocation, Long> {

    @Query("SELECT l FROM LearningLocation l WHERE l.isActive = true AND " +
           "(:search IS NULL OR LOWER(l.yardName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(l.areaName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(l.address) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<LearningLocation> findActiveLocations(@Param("search") String search, Pageable pageable);

    List<LearningLocation> findByIsActiveTrue();

    boolean existsByYardNameAndIsActiveTrue(String yardName);
}
