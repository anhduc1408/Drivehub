package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.SystemPolicy;

import java.util.Optional;

@Repository
public interface SystemPolicyRepository extends JpaRepository<SystemPolicy, Long> {
    
    Optional<SystemPolicy> findByTitleAndIsActiveTrue(String title);
    
    Optional<SystemPolicy> findBySystemPolicyIdAndIsActiveTrue(Long systemPolicyId);

    Page<SystemPolicy> findAllByIsActiveTrue(Pageable pageable);

    boolean existsByTitleAndIsActiveTrue(String title);
}
