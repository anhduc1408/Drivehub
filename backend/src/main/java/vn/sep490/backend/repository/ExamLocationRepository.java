package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.ExamLocation;
import vn.sep490.backend.enums.ExamLocationStatus;

import java.util.Optional;

@Repository
public interface ExamLocationRepository extends JpaRepository<ExamLocation, Long> {
    Page<ExamLocation> findAllByStatusAndIsActiveTrue(ExamLocationStatus status, Pageable pageable);
    Page<ExamLocation> findAllByIsActiveTrue(Pageable pageable);
    
    Page<ExamLocation> findAllByNameContainingIgnoreCaseOrAddressContainingIgnoreCaseAndIsActiveTrue(
            String name, String address, Pageable pageable);

    Page<ExamLocation> findAllByNameContainingIgnoreCaseOrAddressContainingIgnoreCaseAndStatusAndIsActiveTrue(
            String name, String address, ExamLocationStatus status, Pageable pageable);
            
    boolean existsByNameAndIsActiveTrue(String name);
    boolean existsByNameAndExamLocationIdNotAndIsActiveTrue(String name, Long id);
    Optional<ExamLocation> findByExamLocationIdAndIsActiveTrue(Long id);
}
